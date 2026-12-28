import React, { useState, useEffect } from 'react';
import { api } from '../services/api.js';
import { Link } from 'react-router-dom';

export default function AdminLogin({ onLogin }) {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/admin/login', {
        method: 'POST',
        body: Object.fromEntries(new FormData(e.currentTarget)),
      });
      onLogin();
    } catch (x) {
      setError(x.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <form className="panel login-form" onSubmit={submit}>
        <Link to="/" className="brand">
          satyaprakash.
        </Link>
        <h1>Sign in</h1>
        <p>Private portfolio administration</p>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button className="button primary" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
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
