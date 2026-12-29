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
    <>
    <aside className="admin-sidebar">
      <div className="admin-sidebar-heading">
        <Link className="brand" to="/">
          satyaprakash.
        </Link>
      </div>
      <p className="small">Administration</p>
      <nav aria-label="Admin navigation" className="max-[621px]:hidden!">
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
          <LogOut size={16} /> <span className="max-[621px]:hidden">Sign out</span>
        </button>
      </div>
    </aside>
    <nav
      aria-label="Mobile admin navigation"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-40 mx-auto flex h-15 max-w-md items-center justify-between gap-1 rounded-full border border-[var(--line)] bg-[var(--panel)] p-2 text-[var(--text)] shadow-xl min-[621px]:hidden"
    >
      {tabs.map(([t, Icon]) => {
        const selected = t === tab;
        return (
          <button
            type="button"
            key={t}
            aria-label={t}
            aria-pressed={selected}
            onClick={() => setTab(t)}
            className={`flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors motion-reduce:transition-none ${selected ? 'bg-[var(--text)] px-3 text-[var(--bg)]' : 'text-[var(--muted)] hover:bg-[var(--raised)]'}`}
          >
            <Icon size={19} aria-hidden="true" />
            {selected && <span>{t}</span>}
          </button>
        );
      })}
    </nav>
    </>
  );
}
