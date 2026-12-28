import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowUpRight, Sun, Moon } from 'lucide-react';
import { useData } from '../../context/DataContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import Ext from '../common/Ext.jsx';

export default function Navbar() {
  const { profile: p } = useData();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link className="brand" to="/">
          satyaprakash<span>.</span>
        </Link>
        <div className="nav-actions">
          <button
            className="icon-btn"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <button
            className="nav-toggle"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <nav className={open ? 'nav-links open' : 'nav-links'} aria-label="Main navigation">
          {[
            ['About', '/#about'],
            ['Projects', '/projects'],
            ['Experience', '/#experience'],
            ['Contact', '/#contact'],
          ].map(([label, url]) => (
            <Link onClick={() => setOpen(false)} key={label} to={url}>
              {label}
            </Link>
          ))}
          {p.resumeUrl && (
            <Ext className="button secondary" href={p.resumeUrl}>
              Resume <ArrowUpRight size={14} />
            </Ext>
          )}
        </nav>
      </div>
    </header>
  );
}
