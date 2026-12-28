import React from 'react';
import SectionTitle from '../common/SectionTitle.jsx';

export default function DashboardOverview({ projects, messages, onOpenInbox }) {
  return (
    <>
      <SectionTitle title="Dashboard" desc="Manage your portfolio and messages." />
      <div className="stats">
        {[
          ['Projects', projects.length],
          ['Messages', messages.length],
          ['Unread', messages.filter((m) => !m.read && !m.archived).length],
          ['Failed emails', messages.filter((m) => m.delivery === 'failed').length],
        ].map(([n, v]) => (
          <div className="panel" key={n}>
            <p>{n}</p>
            <h2>{v}</h2>
          </div>
        ))}
      </div>
      <div className="panel">
        <SectionTitle title="Recent messages">
          <button className="button secondary" onClick={onOpenInbox}>
            Open inbox
          </button>
        </SectionTitle>
        {messages.slice(0, 5).map((m) => (
          <div className="admin-row" key={m._id}>
            <div>
              {m.subject}
              <p>{m.name}</p>
            </div>
            <span className="small">{m.delivery}</span>
          </div>
        ))}
        {!messages.length && <p>No messages yet.</p>}
      </div>
    </>
  );
}
