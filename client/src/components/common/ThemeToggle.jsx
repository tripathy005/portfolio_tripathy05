import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';

export default function ThemeToggle({ showLabel = false }) {
  const { theme, toggleTheme } = useTheme();
  const label = theme === 'dark' ? 'Light mode' : 'Dark mode';
  return (
    <button
      type="button"
      className={showLabel ? 'button secondary theme-toggle' : 'icon-btn theme-toggle'}
      aria-label={'Switch to ' + label.toLowerCase()}
      onClick={toggleTheme}
    >
      {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
      {showLabel && <span>{label}</span>}
    </button>
  );
}
