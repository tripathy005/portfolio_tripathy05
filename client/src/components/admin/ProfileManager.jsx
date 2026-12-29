import React, { useState, useEffect } from 'react';
import { api } from '../../services/api.js';
import SectionTitle from '../common/SectionTitle.jsx';
import { useData } from '../../context/DataContext.jsx';
import { PROFILE_SECTIONS, PersonalDetails, ProfileItems } from './ProfileSections.jsx';

export default function ProfileManager({ refresh }) {
  const { profile } = useData();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [section, setSection] = useState('basic');
  const [p, setP] = useState(profile);
  useEffect(() => setP(profile), [profile]);

  async function save(e) {
    e.preventDefault();
    if (uploads || busy) return;
    setStatus('');
    setBusy(true);
    try {
      let cleanupPending = false;
      await api('/admin/profile', { method: 'PUT', body: p, onCleanupPending: () => { cleanupPending = true; } });
      await refresh();
      setStatus(cleanupPending ? 'Profile saved. Some file deletions will retry on a later save.' : 'Profile saved.');
    } catch (e) {
      setStatus(e.message);
    } finally {
      setBusy(false);
    }
  }
  const change = (k, v) => setP((prev) => ({ ...prev, [k]: v }));
  const onBusy = (delta) => setUploads((n) => n + delta);

  return (
    <>
      <SectionTitle title="Profile and links" desc="Manage your public portfolio details." />
      <form className="panel admin-form profile-form" onSubmit={save}>
        <div className="profile-section-nav" role="group" aria-label="Profile sections">
          {PROFILE_SECTIONS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={section === id}
              disabled={uploads > 0 || busy}
              className={section === id ? 'selected' : ''}
              onClick={() => setSection(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <fieldset disabled={busy} className="profile-section-content">
          <legend>{PROFILE_SECTIONS.find(([id]) => id === section)[1]}</legend>
          {section === 'basic' ? (
            <PersonalDetails profile={p} change={change} setProfile={setP} onBusy={onBusy} />
          ) : (
            <ProfileItems
              key={section}
              section={section}
              rows={p[section]}
              setProfile={setP}
              onBusy={onBusy}
              uploads={uploads}
              saving={busy}
            />
          )}
        </fieldset>
        <div className="profile-save">
          <p className="small" role="status">
            {status || (uploads ? 'Uploading files…' : 'Save changes from all sections together.')}
          </p>
          <button className="button primary" disabled={busy || uploads > 0}>
            {busy ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </>
  );
}
