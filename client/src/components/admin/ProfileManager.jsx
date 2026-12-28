import AssetUpload from './AssetUpload.jsx';
import React, { useState, useEffect } from 'react';
import { api } from '../../services/api.js';
import SectionTitle from '../common/SectionTitle.jsx';

import { useData } from '../../context/DataContext.jsx';

export default function ProfileManager({ refresh }) {
  const { profile } = useData();
  const [status, setStatus] = useState(''),
    [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [p, setP] = useState(profile);
  useEffect(() => setP(profile), [profile]);
  async function save(e) {
    e.preventDefault();
    if (uploads) return;
    setStatus('');
    setBusy(true);
    try {
      await api('/admin/profile', { method: 'PUT', body: p });
      await refresh();
      setStatus('Profile saved.');
    } catch (e) {
      setStatus(e.message);
    } finally {
      setBusy(false);
    }
  }
  const change = (k, v) => setP((prev) => ({ ...prev, [k]: v }));
  return (
    <>
      <SectionTitle title="Profile and links" desc="Manage your public portfolio details." />
      <form className="panel admin-form" onSubmit={save}>
        {[
          ['name', 'Full name'],
          ['role', 'Role'],
          ['intro', 'Hero introduction'],
          ['about', 'About me'],
          ['github', 'GitHub URL'],
          ['linkedin', 'LinkedIn URL'],
          ['portraitUrl', 'Portrait URL'],
        ].map(([k, label]) => (
          <label key={k}>
            {label}
            {['intro', 'about'].includes(k) ? (
              <textarea rows={3} value={p[k]} onChange={(e) => change(k, e.target.value)} />
            ) : (
              <input value={p[k]} onChange={(e) => change(k, e.target.value)} />
            )}
          </label>
        ))}
        <AssetUpload
          kind="resume"
          label="Resume PDF"
          value={p.resumeAsset ? [p.resumeAsset] : []}
          onChange={(assets) =>
            setP((prev) => ({
              ...prev,
              resumeAsset: assets[0] || null,
              resumeUrl: assets[0]?.url || '',
            }))
          }
          onBusy={(delta) => setUploads((n) => n + delta)}
        />
        {p.resumeUrl && !p.resumeAsset && <p className="small">Current resume: {p.resumeUrl}</p>}
        {[
          ['skills', 'Skills', ['label', 'value']],
          ['experience', 'Experience', ['company', 'role', 'date', 'description']],
          ['education', 'Education', ['title', 'detail']],
        ].map(([k, label, fields]) => (
          <fieldset className="editor-group" key={k}>
            <legend>{label}</legend>
            {p[k].map((row, i) => (
              <div className="editor-row" key={i}>
                {fields.map((f) => (
                  <label key={f}>
                    {f}
                    <input
                      value={row[f]}
                      onChange={(e) =>
                        change(
                          k,
                          p[k].map((r, j) => (j === i ? { ...r, [f]: e.target.value } : r)),
                        )
                      }
                    />
                  </label>
                ))}
                {k === 'experience' && (
                  <AssetUpload
                    kind="logos"
                    label="Company logo"
                    value={row.logo ? [row.logo] : []}
                    onChange={(assets) =>
                      setP((prev) => ({
                        ...prev,
                        experience: prev.experience.map((r, j) =>
                          j === i ? { ...r, logo: assets[0] || null } : r,
                        ),
                      }))
                    }
                    onBusy={(delta) => setUploads((n) => n + delta)}
                  />
                )}
                <button
                  type="button"
                  className="button secondary"
                  disabled={uploads > 0}
                  onClick={() =>
                    change(
                      k,
                      p[k].filter((_, j) => j !== i),
                    )
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              className="button secondary"
              onClick={() => change(k, [...p[k], Object.fromEntries(fields.map((f) => [f, '']))])}
            >
              Add {label.toLowerCase()}
            </button>
          </fieldset>
        ))}
        {['certifications', 'achievements'].map((k) => (
          <fieldset className="editor-group" key={k}>
            <legend>{k}</legend>
            {p[k].map((v, i) => (
              <div className="editor-row" key={i}>
                <input
                  aria-label={k + ' ' + (i + 1)}
                  value={v}
                  onChange={(e) =>
                    change(
                      k,
                      p[k].map((a, j) => (j === i ? e.target.value : a)),
                    )
                  }
                />
                <button
                  type="button"
                  className="button secondary"
                  onClick={() =>
                    change(
                      k,
                      p[k].filter((_, j) => j !== i),
                    )
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              className="button secondary"
              onClick={() => change(k, [...p[k], ''])}
            >
              Add
            </button>
          </fieldset>
        ))}
        <button className="button primary" disabled={busy || uploads > 0}>
          {busy ? 'Saving…' : 'Save profile'}
        </button>
        {status && <p role="status">{status}</p>}
      </form>
    </>
  );
}
