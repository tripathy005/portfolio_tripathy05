import AssetUpload from './AssetUpload.jsx';
import React, { useState, useEffect } from 'react';
import { api } from '../../services/api.js';
import SectionTitle from '../common/SectionTitle.jsx';

import { useData } from '../../context/DataContext.jsx';
import { Plus, X, Trash2 } from 'lucide-react';

const emptyProject = {
  slug: '',
  title: '',
  category: 'Full Stack',
  description: '',
  stack: [],
  details: '',
  features: [],
  github: '',
  demo: '',
  image: '',
  images: [],
  featured: false,
};
export default function ProjectManager({ refresh }) {
  const { projects } = useData();
  const [edit, setEdit] = useState(null),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false),
    [uploads, setUploads] = useState(0);
  const save = async (e) => {
    e.preventDefault();
    if (uploads) return;
    setBusy(true);
    setError('');
    setNotice('');
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const data = {
      slug: f.slug,
      title: f.title,
      category: f.category,
      description: f.description,
      stack: f.stack
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean),
      details: f.details,
      features: f.features
        .split('\n')
        .map((v) => v.trim())
        .filter(Boolean),
      github: f.github,
      demo: f.demo,
      image: f.image,
      images: edit.images || [],
      featured: f.featured === 'on',
    };
    try {
      await api('/admin/projects' + (edit._id ? '/' + edit._id : ''), {
        method: edit._id ? 'PUT' : 'POST',
        body: data,
        onCleanupPending: () => setNotice('Project saved. Some file deletions will retry on a later save.'),
      });
      await refresh();
      setEdit(null);
    } catch (x) {
      setError(x.message);
    } finally {
      setBusy(false);
    }
  };
  const remove = async (p) => {
    if (!p._id || !confirm('Delete ' + p.title + '?')) return;
    setError('');
    setNotice('');
    try {
      await api('/admin/projects/' + p._id, { method: 'DELETE', onCleanupPending: () => setNotice('Project deleted. Some file deletions will retry on a later save.') });
      await refresh();
    } catch (e) {
      setError(e.message);
    }
  };
  return (
    <>
      <SectionTitle title="Projects">
        <button
          className="button primary"
          disabled={uploads > 0}
          onClick={() => setEdit({ ...emptyProject })}
        >
          <Plus size={17} /> Add project
        </button>
      </SectionTitle>
      {error && <p className="error">{error}</p>}
      {notice && <p className="small" role="status">{notice}</p>}
      {edit && (
        <form className="panel admin-form" key={edit._id || 'new'} onSubmit={save}>
          <div className="section-title">
            <h3>{edit._id ? 'Edit project' : 'New project'}</h3>
            <button
              type="button"
              className="icon-btn"
              aria-label="Close editor"
              disabled={uploads > 0}
              onClick={() => setEdit(null)}
            >
              <X />
            </button>
          </div>
          <div className="form-row">
            <label>
              Title
              <input name="title" required defaultValue={edit.title} />
            </label>
            <label>
              Slug
              <input
                name="slug"
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                defaultValue={edit.slug}
              />
            </label>
          </div>
          <label>
            Category
            <select name="category" defaultValue={edit.category}>
              {['Full Stack', 'Frontend', 'Backend', 'Other'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Short description
            <input name="description" required maxLength={280} defaultValue={edit.description} />
          </label>
          <label>
            Tech stack (comma separated)
            <input name="stack" defaultValue={edit.stack.join(', ')} />
          </label>
          <label>
            Overview
            <textarea name="details" rows={4} defaultValue={edit.details} />
          </label>
          <label>
            Features (one per line)
            <textarea name="features" rows={4} defaultValue={edit.features.join('\n')} />
          </label>
          {['github', 'demo', 'image'].map((x) => (
            <label key={x}>
              {x === 'image' ? 'Screenshot URL' : x === 'github' ? 'GitHub URL' : 'Live demo URL'}
              <input name={x} defaultValue={edit[x]} />
            </label>
          ))}
          <AssetUpload
            kind="screenshots"
            label="Project screenshots"
            multiple
            value={edit.images || []}
            onChange={(images) => setEdit((prev) => ({ ...prev, images }))}
            onBusy={(delta) => setUploads((n) => n + delta)}
          />
          <label className="check">
            <input type="checkbox" name="featured" defaultChecked={edit.featured} /> Featured on
            homepage
          </label>
          <div className="actions">
            <button className="button primary" disabled={busy || uploads > 0}>
              {busy ? 'Saving…' : 'Save project'}
            </button>
            <button
              className="button secondary"
              type="button"
              disabled={uploads > 0}
              onClick={() => setEdit(null)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      <div className="panel admin-list">
        {projects.map((p) => (
          <div className="admin-row" key={p.slug}>
            <div>
              <h3>{p.title}</h3>
              <p>
                {p.category}
                {p.featured ? ' · Featured' : ''}
              </p>
            </div>
            <div className="actions">
              <button
                className="button secondary"
                disabled={uploads > 0}
                onClick={() => setEdit(p)}
              >
                Edit
              </button>
              <button
                className="icon-btn"
                aria-label={'Delete ' + p.title}
                onClick={() => remove(p)}
              >
                <Trash2 size={17} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
