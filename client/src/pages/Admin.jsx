import React, { useState, useEffect } from 'react';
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
  const { projects, refresh } = useData();
  async function reload() {
    try {
      setMessages(await api('/admin/messages'));
      setErr('');
    } catch (e) {
      if (e.status === 401) setAuth(false);
      else setErr(e.message);
    }
  }
  useEffect(() => {
    api('/admin/session')
      .then(() => setAuth(true))
      .catch(() => setAuth(false));
  }, []);
  useEffect(() => {
    if (auth) {
      reload();
      refresh();
    }
  }, [auth]);
  if (auth === null) return <div className="empty">Checking session…</div>;
  if (!auth) return <AdminLogin onLogin={() => setAuth(true)} />;
  async function logout() {
    try {
      await api('/admin/logout', { method: 'POST', body: {} });
      setAuth(false);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <main className="admin-shell">
      <AdminSidebar tab={tab} setTab={setTab} logout={logout} />
      <div className="admin-main">
        {err && <p className="error">{err}</p>}
        {tab === 'Overview' && (
          <DashboardOverview
            projects={projects}
            messages={messages}
            onOpenInbox={() => setTab('Inbox')}
          />
        )}
        {tab === 'Inbox' && <Inbox messages={messages} reload={reload} />}{' '}
        {tab === 'Projects' && <ProjectManager refresh={refresh} />}{' '}
        {tab === 'Profile' && <ProfileManager refresh={refresh} />}
      </div>
    </main>
  );
}
