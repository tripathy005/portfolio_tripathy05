import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext.jsx';
import { api } from '../services/api.js';
import AdminLogin from './AdminLogin.jsx';
import Inbox from '../components/admin/Inbox.jsx';
import ProjectManager from '../components/admin/ProjectManager.jsx';
import ProfileManager from '../components/admin/ProfileManager.jsx';
import DashboardOverview from '../components/admin/DashboardOverview.jsx';
import AdminSidebar from '../components/admin/AdminSidebar.jsx';

export default function Admin() {
  const [auth, setAuth] = useState(null),
    [messages, setMessages] = useState([]),
    [tab, setTab] = useState('Overview'),
    [err, setErr] = useState('');
  const { projects, refresh, hasLiveData, connection } = useData();
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [sessionError, setSessionError] = useState('');
  const [sessionRecovering, setSessionRecovering] = useState(false);
  const messageRequest = useRef(null);
  async function reload() {
    messageRequest.current?.abort();
    const controller = new AbortController();
    messageRequest.current = controller;
    try {
      const result = await api('/admin/messages', { signal: controller.signal });
      if (controller.signal.aborted) return;
      setMessages(result);
      setErr('');
    } catch (e) {
      if (controller.signal.aborted) return;
      if (e.status === 401) setAuth(false);
      else setErr(e.message);
    } finally {
      if (messageRequest.current === controller) messageRequest.current = null;
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setSessionError('');
    setSessionRecovering(false);
    api('/admin/session', {
      signal,
      onRetry: () => setSessionRecovering(true),
    })
      .then(() => { if (!signal.aborted) setAuth(true); })
      .catch((error) => {
        if (signal.aborted) return;
        if (error.status === 401) setAuth(false);
        else setSessionError(error.message);
      });
    return () => controller.abort();
  }, [sessionAttempt]);
  useEffect(() => {
    if (auth) {
      reload();
      refresh();
    } else {
      setMessages([]);
    }
    return () => messageRequest.current?.abort();
  }, [auth]);
  if (auth === null) return (
    <main className="empty">
      <p role="status">{sessionError || (sessionRecovering ? 'Connecting to server…' : 'Checking session…')}</p>
      {sessionError && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <button type="button" className="button primary" onClick={() => setSessionAttempt((n) => n + 1)}>Retry connection</button>
          <Link to="/" className="button secondary">Return to portfolio</Link>
        </div>
      )}
    </main>
  );
  if (!auth) return <AdminLogin onLogin={() => setAuth(true)} />;
  async function logout() {
    try {
      await api('/admin/logout', { method: 'POST', body: {} });
      messageRequest.current?.abort();
      setMessages([]);
      setAuth(false);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <main className="admin-shell max-[621px]:grid-rows-[auto_1fr]">
      <AdminSidebar tab={tab} setTab={setTab} logout={logout} />
      <div className="admin-main max-[621px]:pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]!">
        {err && <p className="error">{err}</p>}
        {tab === 'Overview' && (
          <DashboardOverview
            projects={projects}
            messages={messages}
            onOpenInbox={() => setTab('Inbox')}
          />
        )}
        {tab === 'Inbox' && <Inbox messages={messages} reload={reload} />}{' '}
        {['Projects', 'Profile'].includes(tab) && !hasLiveData && (
          <p role="status" className="panel empty">
            {connection === 'unavailable'
              ? 'Live data is unavailable. Retry the connection before editing.'
              : 'Waiting for live portfolio data before editing…'}
          </p>
        )}
        {tab === 'Projects' && hasLiveData && <ProjectManager refresh={refresh} />}
        {tab === 'Profile' && hasLiveData && <ProfileManager refresh={refresh} />}
      </div>
    </main>
  );
}
