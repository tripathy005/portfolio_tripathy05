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
    <MobileAdminNav tabs={tabs} tab={tab} setTab={setTab} />
    </>
  );
}

function MobileAdminNav({ tabs, tab, setTab }) {
  const activeIndex = Math.max(0, tabs.findIndex(([name]) => name === tab));
  const activeWidth = 2.25;
  const totalWidth = tabs.length - 1 + activeWidth;
  const columns = tabs.map((_, index) => `minmax(0, ${index === activeIndex ? activeWidth : 1}fr)`).join(' ');

  return (
    <nav
      aria-label="Mobile admin navigation"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-40 mx-auto h-15 max-w-md rounded-full border border-white/20 bg-[#242424] p-[7px] text-[var(--text)] shadow-[0_12px_32px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.06),inset_0_1px_0_rgba(255,255,255,0.08)] [[data-theme=light]_&]:border-black/15 [[data-theme=light]_&]:bg-white [[data-theme=light]_&]:shadow-[0_10px_28px_rgba(0,0,0,0.18),0_1px_4px_rgba(0,0,0,0.08)] min-[621px]:hidden"
    >
      <div
        className="relative grid h-full w-full transition-[grid-template-columns] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{ gridTemplateColumns: columns }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 rounded-full bg-[var(--text)] shadow-sm transition-[left] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ left: `${activeIndex / totalWidth * 100}%`, width: `${activeWidth / totalWidth * 100}%` }}
        />
        {tabs.map(([name, Icon], index) => {
          const selected = index === activeIndex;
          return (
            <button
              type="button"
              key={name}
              aria-label={name}
              aria-pressed={selected}
              onClick={() => setTab(name)}
              className={`relative z-10 flex min-h-11 min-w-0 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text)] motion-reduce:transition-none ${selected ? 'text-[var(--bg)]' : 'text-[var(--muted)]'}`}
            >
              <Icon size={19} className="shrink-0" aria-hidden="true" />
              <span
                aria-hidden="true"
                className={`overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${selected ? 'ml-1.5 max-w-20 opacity-100' : 'ml-0 max-w-0 opacity-0'}`}
              >
                {name}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
