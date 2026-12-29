import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DataProvider from './context/DataContext.jsx';
import ThemeProvider from './context/ThemeContext.jsx';
import WeatherProvider from './context/WeatherContext.jsx';
import Scroll from './components/common/Scroll.jsx';
import ConnectionStatus from './components/common/ConnectionStatus.jsx';
import Home from './pages/Home.jsx';
import Projects from './pages/Projects.jsx';
import Detail from './pages/ProjectDetail.jsx';
import Admin from './pages/Admin.jsx';

const Resume = lazy(() => import('./pages/Resume.jsx'));

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <WeatherProvider>
          <DataProvider>
            <Scroll />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:slug" element={<Detail />} />
              <Route
                path="/resume"
                element={
                  <Suspense fallback={<main className="empty">Loading resume viewer…</main>}>
                    <Resume />
                  </Suspense>
                }
              />
              <Route path="/admin/*" element={<Admin />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <ConnectionStatus />
          </DataProvider>
        </WeatherProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
