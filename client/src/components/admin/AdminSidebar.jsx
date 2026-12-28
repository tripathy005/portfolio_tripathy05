import React from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Mail, FolderOpen, UserRound, LogOut } from 'lucide-react';

export default function AdminSidebar({ tab, setTab, logout }) {
  const tabs = [
    ['Overview', LayoutDashboard],
    ['Inbox', Mail],
    ['Projects', FolderOpen],
    ['Profile', UserRound],
  ];
  return (
    <aside className="admin-sidebar">
      <Link className="brand" to="/">
        satyaprakash.
      </Link>
      <p className="small">Administration</p>
      <nav>
        {tabs.map(([t, Icon]) => (
          <button key={t} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>
            <Icon size={18} />
            {t}
          </button>
        ))}
      </nav>
      <button className="button secondary logout" onClick={logout}>
        <LogOut size={16} /> Sign out
      </button>
    </aside>
  );
}
