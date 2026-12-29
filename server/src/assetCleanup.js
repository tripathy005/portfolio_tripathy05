// Only canonical URLs and UUIDs created by our uploader are eligible for deletion.
const uuid = '[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}';
const managedId = new RegExp('^portfolio/(?:(resume)/(' + uuid + ')\\.pdf|(screenshots|logos)/(' + uuid + '))$');
const key = (asset) => asset.resourceType + ':' + asset.publicId;
const plain = (value) => value?.toObject ? value.toObject() : value;
function managedAsset(asset, cloudName) {
  if (!cloudName || !asset || typeof asset.publicId !== 'string') return null;
  const match = managedId.exec(asset.publicId);
  if (!match || asset.resourceType !== (match[1] ? 'raw' : 'image')) return null;
  try {
    const url = new URL(asset.url);
    if (url.origin !== 'https://res.cloudinary.com') return null;
    const prefix = '/' + cloudName + '/' + asset.resourceType + '/upload/';
    if (!url.pathname.startsWith(prefix)) return null;
    const path = url.pathname.slice(prefix.length).replace(/^v\d+\//, '');
    if (asset.resourceType === 'raw' ? path !== asset.publicId :
      !['.png', '.jpg', '.jpeg', '.webp'].some((ext) => path === asset.publicId + ext)) return null;
    return { publicId: asset.publicId, resourceType: asset.resourceType, url: asset.url };
  } catch {
    return null;
  }
}

// Legacy saved URLs are eligible only if they identify a canonical upload made
// by this portfolio in the configured Cloudinary account.
function managedUrl(value, cloudName, kind) {
  try {
    const url = new URL(value);
    const resourceType = kind === 'resume' ? 'raw' : 'image';
    const prefix = '/' + cloudName + '/' + resourceType + '/upload/';
    if (url.origin !== 'https://res.cloudinary.com' || !url.pathname.startsWith(prefix)) return null;
    let publicId = url.pathname.slice(prefix.length).replace(/^v\d+\//, '');
    if (resourceType === 'image') publicId = publicId.replace(/\.(png|jpe?g|webp)$/, '');
    if (!publicId.startsWith('portfolio/' + kind + '/')) return null;
    return managedAsset({ url: value, publicId, resourceType }, cloudName);
  } catch {
    return null;
  }
}

// Also protect legacy URL fields and transformed/versioned URLs, not only asset metadata.
function refersTo(value, asset, cloudName) {
  if (typeof value === 'string') {
    if (value === asset.publicId || value === asset.url) return true;
    // Conservative check: protect references even inside text or transformed URLs.
    return value.includes('res.cloudinary.com/' + cloudName + '/') &&
      value.includes(asset.publicId);
  }
  if (value && typeof value === 'object') {
    if (value.publicId === asset.publicId && value.resourceType === asset.resourceType) return true;
    return Object.values(plain(value)).some((item) => refersTo(item, asset, cloudName));
  }
  return false;
}

export function createAssetCleanup({ db, cloudName, destroyAsset }) {
  // Render runs this low-traffic portfolio as one instance. Serialize writes that may
  // add/remove references so a cleanup cannot race another save in this process.
  let tail = Promise.resolve();
  function serialize(work) {
    const result = tail.then(work);
    tail = result.catch(() => {});
    return result;
  }

  async function enqueue(previous, next) {
    const old = plain(previous);
    if (!old) return;
    const candidates = [
      old.resumeAsset,
      managedUrl(old.resumeUrl, cloudName, 'resume'),
      managedUrl(old.image, cloudName, 'screenshots'),
      ...(old.experience || []).map((item) => item.logo),
      ...(old.images || []),
    ];
    const assets = new Map();
    for (const candidate of candidates) {
      const asset = managedAsset(candidate, cloudName);
      if (asset && !refersTo(next, asset, cloudName)) assets.set(key(asset), asset);
    }
    // Queue before changing MongoDB. If the write fails, the reference check will
    // still protect the old file and remove the obsolete queue record later.
    for (const [id, asset] of assets) {
      await db.AssetCleanup.updateOne({ _id: id }, { $setOnInsert: asset }, { upsert: true });
    }
  }

  async function flush() {
    if (!db.AssetCleanup || !cloudName) return false;
    try {
      const pending = await db.AssetCleanup.find().limit(25);
      if (!pending.length) return false;
      const [profile, projects] = await Promise.all([
        db.Profile.findOne({ key: 'main' }),
        db.Project.find(),
      ]);
      const saved = [plain(profile)?.data, ...projects.map(plain)];
      let warning = pending.length === 25;
      for (let i = 0; i < pending.length; i += 5) {
        await Promise.all(pending.slice(i, i + 5).map(async (record) => {
          const asset = managedAsset(record, cloudName);
          try {
            if (!asset || saved.some((doc) => refersTo(doc, asset, cloudName))) {
              await db.AssetCleanup.deleteOne({ _id: record._id });
              return;
            }
            await destroyAsset(asset);
            await db.AssetCleanup.deleteOne({ _id: record._id });
          } catch {
            warning = true;
            console.warn('Portfolio asset cleanup pending; will retry on a later admin save.');
          }
        }));
      }
      return warning;
    } catch {
      // If the reference lookup fails, no deletion is attempted.
      console.warn('Portfolio asset cleanup could not be completed; will retry on a later admin save.');
      return true;
    }
  }

  return { enqueue, flush, serialize };
}
