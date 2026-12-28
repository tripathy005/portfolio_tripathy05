import React from 'react';
import { Link } from 'react-router-dom';
import ThemeToggle from '../common/ThemeToggle.jsx';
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
      <div className="admin-sidebar-heading">
        <Link className="brand" to="/">
          satyaprakash.
        </Link>
      </div>
      <p className="small">Administration</p>
      <nav>
        {tabs.map(([t, Icon]) => (
          <button
            key={t}
            className={t === tab ? 'active' : ''}
            aria-pressed={t === tab}
            onClick={() => setTab(t)}
          >
            <Icon size={18} />
            {t}
          </button>
        ))}
      </nav>
      <div className="admin-sidebar-actions">
        <ThemeToggle showLabel />
        <button className="button secondary logout" onClick={logout}>
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </aside>
  );
}
