import React, { createContext, useContext, useState, useEffect } from 'react';
import seed from '../../../shared/portfolio.json';
import { api } from '../services/api.js';

const DataContext = createContext(null);
export const useData = () => useContext(DataContext);
export default function DataProvider({ children }) {
  const [profile, setProfile] = useState(seed.profile),
    [projects, setProjects] = useState(seed.projects),
    [online, setOnline] = useState(false);
  async function refresh() {
    try {
      const [p, j] = await Promise.all([api('/profile'), api('/projects')]);
      setProfile(p);
      setProjects(j);
      setOnline(true);
    } catch {
      setOnline(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  return (
    <DataContext.Provider value={{ profile, projects, online, refresh }}>
      {children}
    </DataContext.Provider>
  );
}
