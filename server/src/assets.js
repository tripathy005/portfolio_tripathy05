import { v2 as cloudinary } from 'cloudinary';
import { randomUUID } from 'node:crypto';
import multer from 'multer';

export const receiveAsset = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 0, parts: 2 },
}).single('file');

export function checkAsset(kind, file) {
  if (!['screenshots', 'logos', 'resume'].includes(kind) || !file) {
    throw Object.assign(Error('Choose a supported file'), { status: 400 });
  }
  const b = file.buffer;
  const pdf = file.mimetype === 'application/pdf' && b.subarray(0, 5).toString() === '%PDF-';
  const jpeg = file.mimetype === 'image/jpeg' && b[0] === 255 && b[1] === 216 && b[2] === 255;
  const png =
    file.mimetype === 'image/png' &&
    b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const webp =
    file.mimetype === 'image/webp' &&
    b.subarray(0, 4).toString() === 'RIFF' &&
    b.subarray(8, 12).toString() === 'WEBP';
  if (kind === 'resume' ? !pdf : !(jpeg || png || webp)) {
    throw Object.assign(
      Error(kind === 'resume' ? 'Upload a PDF file' : 'Upload a PNG, JPEG or WebP image'),
      { status: 400 },
    );
  }
}

export function createAssetUploader(env) {
  return async (kind, file) => {
    if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
      throw Object.assign(Error('Cloudinary is not configured'), { status: 503 });
    }
    const resourceType = kind === 'resume' ? 'raw' : 'image';
    const publicId = 'portfolio/' + kind + '/' + randomUUID() + (kind === 'resume' ? '.pdf' : '');
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            cloud_name: env.CLOUDINARY_CLOUD_NAME,
            api_key: env.CLOUDINARY_API_KEY,
            api_secret: env.CLOUDINARY_API_SECRET,
            resource_type: resourceType,
            public_id: publicId,
            overwrite: false,
            secure: true,
          },
          (error, result) =>
            error
              ? reject(Object.assign(Error('Cloudinary upload failed'), { status: 502 }))
              : resolve(result),
        )
        .end(file.buffer);
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
      resourceType,
      originalName: file.originalname.slice(0, 200),
    };
  };
}

export function createAssetDestroyer(env) {
  return async ({ publicId, resourceType }) => {
    if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET)
      throw Error('Cloudinary is not configured');
    const result = await cloudinary.uploader.destroy(publicId, {
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      resource_type: resourceType,
      type: 'upload',
      invalidate: true,
      timeout: 10000,
    });
    if (!['ok', 'not found'].includes(result?.result)) throw Error('Cloudinary deletion failed');
  };
}
