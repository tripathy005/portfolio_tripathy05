import React from 'react';
import { Link } from 'react-router-dom';
import ThemeToggle from '../common/ThemeToggle.jsx';
import { LayoutDashboard, Mail, FolderOpen, UserRound, LogOut, House } from 'lucide-react';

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
        <Link
          to="/"
          className="button secondary admin-portfolio-link"
          aria-label="View portfolio"
          title="View portfolio"
        >
          <House size={17} aria-hidden="true" />
          <span>View portfolio</span>
        </Link>
        <ThemeToggle showLabel />
        <button
          className="button secondary logout"
          onClick={logout}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut size={16} /> <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
