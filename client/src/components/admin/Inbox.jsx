import React, { useState, useEffect } from 'react';
import { api } from '../../services/api.js';
import SectionTitle from '../common/SectionTitle.jsx';
import { Search, Star, Archive, Trash2, ArrowUpRight, RefreshCw } from 'lucide-react';

export default function Inbox({ messages, reload }) {
  const [filter, setFilter] = useState('All'),
    [query, setQuery] = useState(''),
    [selected, setSelected] = useState(null),
    [error, setError] = useState('');
  const item = messages.find((m) => m._id === selected);
  const visible = messages.filter(
    (m) =>
      (filter === 'Archived'
        ? m.archived
        : !m.archived &&
          (filter === 'All' ||
            (filter === 'Unread' && !m.read) ||
            (filter === 'Starred' && m.starred))) &&
      [m.name, m.email, m.subject, m.message].join(' ').toLowerCase().includes(query.toLowerCase()),
  );
  async function update(m, body) {
    setError('');
    try {
      await api('/admin/messages/' + m._id, { method: 'PATCH', body });
      await reload();
    } catch (e) {
      setError(e.message);
    }
  }
  async function remove() {
    if (!item || !confirm('Permanently delete this message?')) return;
    try {
      await api('/admin/messages/' + item._id, { method: 'DELETE' });
      setSelected(null);
      await reload();
    } catch (e) {
      setError(e.message);
    }
  }
  async function retry() {
    try {
      await api('/admin/messages/' + item._id + '/retry', { method: 'POST', body: {} });
      await reload();
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <>
      <SectionTitle title="Inbox" desc="Messages received through your public contact form." />
      <div className="gallery-controls">
        <div className="filters">
          {['All', 'Unread', 'Starred', 'Archived'].map((x) => (
            <button
              key={x}
              className={x === filter ? 'selected' : ''}
              aria-pressed={x === filter}
              onClick={() => setFilter(x)}
            >
              {x}
            </button>
          ))}
        </div>
        <label className="search">
          <Search size={16} />
          <input
            aria-label="Search messages"
            placeholder="Search inbox"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="inbox-grid panel">
        <div className="message-list">
          {visible.map((m) => (
            <button
              key={m._id}
              className={'message-item ' + (selected === m._id ? 'active' : '')}
              onClick={() => {
                setSelected(m._id);
                if (!m.read) update(m, { read: true });
              }}
            >
              <span className="message-meta">
                {m.name} {!m.read && <span className="unread-dot" />}
                {m.starred && ' ★'}
              </span>
              <strong>{m.subject}</strong>
              <span>{new Date(m.createdAt).toLocaleDateString()}</span>
            </button>
          ))}
          {!visible.length && <p className="empty">No messages</p>}
        </div>
        <div className="message-detail">
          {item ? (
            <>
              <div className="section-title">
                <div>
                  <h3>{item.subject}</h3>
                  <p>
                    {item.name} · {item.email}
                  </p>
                </div>
                <div className="actions">
                  <button
                    className="icon-btn"
                    aria-label="Toggle star"
                    aria-pressed={item.starred}
                    onClick={() => update(item, { starred: !item.starred })}
                  >
                    <Star size={18} fill={item.starred ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={item.archived ? 'Unarchive' : 'Archive'}
                    onClick={() => update(item, { archived: !item.archived })}
                  >
                    <Archive size={18} />
                  </button>
                  <button className="icon-btn" aria-label="Delete message" onClick={remove}>
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
              <p className="small">
                Received {new Date(item.createdAt).toLocaleString()} · Notification: {item.delivery}
              </p>
              <p className="message-body">{item.message}</p>
              <div className="actions">
                <a
                  className="button primary"
                  href={
                    'mailto:' + item.email + '?subject=' + encodeURIComponent('Re: ' + item.subject)
                  }
                >
                  Reply by email <ArrowUpRight size={14} />
                </a>
                <button
                  className="button secondary"
                  onClick={() => update(item, { read: !item.read })}
                >
                  {item.read ? 'Mark unread' : 'Mark read'}
                </button>
                {item.delivery === 'failed' && (
                  <button className="button secondary" onClick={retry}>
                    <RefreshCw size={15} /> Retry notification
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="empty">Select a message to view it.</div>
          )}
        </div>
      </div>
    </>
  );
}
