import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import AssetUpload from './AssetUpload.jsx';

export const PROFILE_SECTIONS = [
  ['basic', 'Personal details'],
  ['skills', 'Skills'],
  ['experience', 'Experience'],
  ['education', 'Education'],
  ['certifications', 'Certifications'],
  ['achievements', 'Achievements'],
];

const GROUP_FIELDS = {
  skills: [
    ['label', 'Skill category'],
    ['value', 'Technologies'],
  ],
  experience: [
    ['company', 'Company'],
    ['role', 'Role'],
    ['date', 'Duration'],
    ['description', 'Description'],
  ],
  education: [
    ['title', 'Qualification'],
    ['detail', 'Institution and duration'],
  ],
};

export function PersonalDetails({ profile, change, setProfile, onBusy }) {
  return (
    <div className="profile-fields">
      {[
        ['name', 'Full name'],
        ['role', 'Role'],
        ['github', 'GitHub URL'],
        ['linkedin', 'LinkedIn URL'],
        ['intro', 'Hero introduction'],
        ['about', 'About me'],
        ['portraitUrl', 'Portrait URL'],
      ].map(([k, label]) => (
        <label
          key={k}
          className={['intro', 'about', 'portraitUrl'].includes(k) ? 'profile-wide' : undefined}
        >
          {label}
          {['intro', 'about'].includes(k) ? (
            <textarea rows={3} value={profile[k]} onChange={(e) => change(k, e.target.value)} />
          ) : (
            <input value={profile[k]} onChange={(e) => change(k, e.target.value)} />
          )}
        </label>
      ))}
      <div className="profile-wide">
        <AssetUpload
          kind="resume"
          label="Resume PDF"
          value={profile.resumeAsset ? [profile.resumeAsset] : []}
          onChange={(assets) =>
            setProfile((prev) => ({
              ...prev,
              resumeAsset: assets[0] || null,
              resumeUrl: assets[0]?.url || '',
            }))
          }
          onBusy={onBusy}
        />
        {profile.resumeUrl && !profile.resumeAsset && (
          <div className="flex flex-wrap items-center gap-2">
            <p className="small">Current resume: {profile.resumeUrl}</p>
            <button type="button" className="button secondary" onClick={() => change('resumeUrl', '')}>
              Remove link
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function ProfileItems({ section, rows, setProfile, onBusy, uploads, saving }) {
  const fields = GROUP_FIELDS[section];
  const update = (callback) =>
    setProfile((prev) => ({ ...prev, [section]: callback(prev[section]) }));
  const edit = (i, field, value) =>
    update((items) =>
      items.map((item, j) => (j === i ? (fields ? { ...item, [field]: value } : value) : item)),
    );
  return (
    <div className="profile-items">
      {rows.map((row, i) => (
        <div className="profile-item" key={i}>
          <div className="profile-item-heading">
            <strong>{fields ? row[fields[0][0]] || 'New entry' : 'Entry ' + (i + 1)}</strong>
            <button
              type="button"
              className="icon-btn"
              aria-label={'Remove entry ' + (i + 1)}
              disabled={uploads > 0 || saving}
              onClick={() => update((items) => items.filter((_, j) => j !== i))}
            >
              <Trash2 size={16} />
            </button>
          </div>
          <div className="profile-fields">
            {fields ? (
              fields.map(([f, label]) => (
                <label key={f} className={f === 'description' ? 'profile-wide' : undefined}>
                  {label}
                  {f === 'description' ? (
                    <textarea
                      rows={3}
                      value={row[f]}
                      onChange={(e) => edit(i, f, e.target.value)}
                    />
                  ) : (
                    <input value={row[f]} onChange={(e) => edit(i, f, e.target.value)} />
                  )}
                </label>
              ))
            ) : (
              <label className="profile-wide">
                {section === 'certifications' ? 'Certification' : 'Achievement'}
                <input value={row} onChange={(e) => edit(i, null, e.target.value)} />
              </label>
            )}
            {section === 'experience' && (
              <div className="profile-wide">
                <AssetUpload
                  kind="logos"
                  label="Company logo"
                  value={row.logo ? [row.logo] : []}
                  onChange={(assets) => edit(i, 'logo', assets[0] || null)}
                  onBusy={onBusy}
                />
              </div>
            )}
          </div>
        </div>
      ))}
      {!rows.length && <p className="small">No entries yet.</p>}
      <button
        type="button"
        className="button secondary profile-add"
        disabled={uploads > 0 || saving}
        onClick={() =>
          update((items) => [
            ...items,
            fields ? Object.fromEntries(fields.map(([f]) => [f, ''])) : '',
          ])
        }
      >
        <Plus size={16} /> Add{' '}
        {section === 'skills'
          ? 'skill'
          : section === 'certifications'
            ? 'certification'
            : section === 'achievements'
              ? 'achievement'
              : 'entry'}
      </button>
    </div>
  );
}
