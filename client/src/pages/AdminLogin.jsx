import React, { useState } from 'react';
import { api } from '../services/api.js';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, X } from 'lucide-react';

export default function AdminLogin({ onLogin }) {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setRecovering(false);
    setError('');
    try {
      await api('/admin/login', {
        method: 'POST',
        onRetry: () => setRecovering(true),
        onBackendReady: () => setRecovering(false),
        body: Object.fromEntries(new FormData(e.currentTarget)),
      });
      onLogin();
    } catch (x) {
      setError(x.message);
    } finally {
      setBusy(false);
      setRecovering(false);
    }
  }
  return (
    <main className="login">
      <form className="panel login-form" onSubmit={submit}>
        <Link
          to="/"
          className="icon-btn login-close"
          aria-label="Close sign in and return to portfolio"
          title="Return to portfolio"
        >
          <X size={20} aria-hidden="true" />
        </Link>
        <Link to="/" className="brand">
          satyaprakash.
        </Link>
        <h1>Sign in</h1>
        <p>Private portfolio administration</p>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <div className="login-password-group">
          <label htmlFor="admin-password">Password</label>
          <span className="password-field">
            <input
              id="admin-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((value) => !value)}
            >
              {showPassword ? (
                <EyeOff size={19} aria-hidden="true" />
              ) : (
                <Eye size={19} aria-hidden="true" />
              )}
            </button>
          </span>
        </div>
        <button className="button primary" disabled={busy}>
          {busy ? (recovering ? 'Connecting…' : 'Signing in…') : 'Sign in'}
        </button>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </form>
    </main>
  );
}
