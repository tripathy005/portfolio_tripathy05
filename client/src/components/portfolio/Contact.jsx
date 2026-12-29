import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import Social from '../common/Social.jsx';
import { api } from '../../services/api.js';

export default function Contact() {
  const [status, setStatus] = useState(''),
    [busy, setBusy] = useState(false),
    [ok, setOk] = useState(false);
  const [recovering, setRecovering] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setRecovering(false);
    setStatus('');
    setOk(false);
    try {
      const result = await api('/contact', {
        method: 'POST',
        onRetry: () => setRecovering(true),
        onBackendReady: () => setRecovering(false),
        body: Object.fromEntries(new FormData(form)),
      });
      setOk(true);
      setStatus(result.message);
      form.reset();
    } catch (err) {
      setStatus(err.message);
    } finally {
      setBusy(false);
      setRecovering(false);
    }
  }
  return (
    <section id="contact" className="section">
      <div className="container contact-grid">
        <div>
          <h2>Let's work together.</h2>
          <p className="lead">
            Have a project, an opportunity or just something to say? Send me a message.
          </p>
          <Social />
        </div>
        <form className="contact-form" onSubmit={submit}>
          <div className="form-row">
            <label>
              Name
              <input name="name" required maxLength={100} placeholder="Your name" />
            </label>
            <label>
              Email
              <input
                name="email"
                type="email"
                required
                maxLength={254}
                placeholder="you@example.com"
              />
            </label>
          </div>
          <label>
            Subject
            <input name="subject" required maxLength={150} placeholder="What is it about?" />
          </label>
          <label>
            Message
            <textarea
              name="message"
              required
              maxLength={3000}
              rows={5}
              placeholder="Tell me a little about it..."
            />
          </label>
          <label className="honeypot" aria-hidden="true">
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
          <p className="small">Your details are used only to respond to your message.</p>
          <button className="button primary" disabled={busy}>
            {busy ? (recovering ? 'Connecting…' : 'Sending…') : 'Send message'} <ArrowRight size={16} />
          </button>
          {status && (
            <p role="status" className={ok ? 'notice' : 'error'}>
              {status}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
