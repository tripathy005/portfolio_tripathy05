import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DataProvider from './context/DataContext.jsx';
import ThemeProvider from './context/ThemeContext.jsx';
import Scroll from './components/common/Scroll.jsx';
import Home from './pages/Home.jsx';
import Projects from './pages/Projects.jsx';
import Detail from './pages/ProjectDetail.jsx';
import Admin from './pages/Admin.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <DataProvider>
          <Scroll />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:slug" element={<Detail />} />
            <Route path="/admin/*" element={<Admin />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </DataProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
