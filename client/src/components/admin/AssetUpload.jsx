import React, { useState } from 'react';
import { uploadAsset } from '../../services/api.js';

export default function AssetUpload({
  kind,
  value = [],
  onChange,
  label,
  multiple = false,
  onBusy,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function select(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    if (multiple && files.length + value.length > 12) {
      setError('Up to 12 screenshots per project.');
      return;
    }
    setBusy(true);
    onBusy?.(1);
    setError('');
    const uploaded = [];
    try {
      for (const file of files) {
        if (file.size > 8 * 1024 * 1024) throw Error('Each file must be 8 MB or smaller.');
        uploaded.push(await uploadAsset(kind, file));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      if (uploaded.length) onChange(multiple ? [...value, ...uploaded] : uploaded.slice(-1));
      setBusy(false);
      onBusy?.(-1);
    }
  }
  return (
    <div className="editor-group">
      <label>
        {label}
        <input
          type="file"
          accept={kind === 'resume' ? 'application/pdf' : 'image/jpeg,image/png,image/webp'}
          multiple={multiple}
          disabled={busy || (multiple && value.length >= 12)}
          onChange={select}
        />
      </label>
      <p className="small">
        {busy ? 'Uploading to Cloudinary…' : 'Maximum 8 MB per file. Save the form to publish changes and remove unused saved uploads.'}
      </p>
      {value.map((asset, i) => (
        <div className="asset-preview" key={asset.publicId}>
          {kind !== 'resume' && <img src={asset.url} alt={'Upload ' + (i + 1)} />}
          <span>{asset.originalName}</span>
          {multiple && (
            <>
              <button
                type="button"
                className="button secondary"
                disabled={busy || i === 0}
                onClick={() => {
                  const next = [...value];
                  [next[i - 1], next[i]] = [next[i], next[i - 1]];
                  onChange(next);
                }}
              >
                ↑
              </button>
              <button
                type="button"
                className="button secondary"
                disabled={busy || i === value.length - 1}
                onClick={() => {
                  const next = [...value];
                  [next[i + 1], next[i]] = [next[i], next[i + 1]];
                  onChange(next);
                }}
              >
                ↓
              </button>
            </>
          )}
          <button
            type="button"
            className="button secondary"
            disabled={busy}
            onClick={() => onChange(value.filter((_, j) => j !== i))}
          >
            Remove
          </button>
        </div>
      ))}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
