import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, FileText } from 'lucide-react';
import { useData } from '../../context/DataContext.jsx';
import ThemeToggle from '../common/ThemeToggle.jsx';
import WeatherClock from '../common/WeatherClock.jsx';
import { useWeather } from '../../context/WeatherContext.jsx';

export default function Navbar() {
  const { profile: p } = useData();
  const { enabled } = useWeather();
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
          <ThemeToggle />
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
          {(p.resumeAsset?.url || p.resumeUrl) && (
            <Link className="button secondary" to="/resume" onClick={() => setOpen(false)}>
              Resume <FileText size={15} />
            </Link>
          )}
        </nav>
        {enabled && <WeatherClock />}
      </div>
    </header>
  );
}
