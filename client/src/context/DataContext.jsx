import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import seed from '../../../shared/portfolio.json';
import { api, RECOVERY_WINDOW_MS } from '../services/api.js';

const DataContext = createContext(null);
export const useData = () => useContext(DataContext);

export default function DataProvider({ children }) {
  const [profile, setProfile] = useState(seed.profile);
  const [projects, setProjects] = useState(seed.projects);
  const [connection, setConnection] = useState('checking');
  const [hasLiveData, setHasLiveData] = useState(false);
  const active = useRef(null);

  const refresh = useCallback(async () => {
    // A newer refresh (including one after an admin save) supersedes older reads.
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    const deadline = Date.now() + RECOVERY_WINDOW_MS;
    const onRetry = () => {
      if (!signal.aborted) setConnection('recovering');
    };
    const options = { signal, deadline, onRetry };
    setConnection('checking');
    try {
      await api('/health', options);
      const [p, j] = await Promise.all([api('/profile', options), api('/projects', options)]);
      if (signal.aborted) return false;
      setProfile(p);
      setProjects(j);
      setHasLiveData(true);
      setConnection('ready');
      return true;
    } catch {
      if (!signal.aborted) {
        setConnection('unavailable');
        controller.abort(); // Cancel any sibling read still retrying.
      }
      return false;
    } finally {
      if (active.current === controller) active.current = null;
    }
  }, []);

  useEffect(() => {
    refresh();
    return () => active.current?.abort();
  }, [refresh]);

  return (
    <DataContext.Provider value={{
      profile, projects, online: connection === 'ready', connection, hasLiveData, refresh,
    }}>
      {children}
    </DataContext.Provider>
  );
}
