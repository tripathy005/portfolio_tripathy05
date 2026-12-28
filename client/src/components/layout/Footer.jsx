import React, { useState, useEffect } from 'react';
import { useData } from '../../context/DataContext.jsx';
import Social from '../common/Social.jsx';

export default function Footer() {
  const { profile: p } = useData();
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <span>
          © {new Date().getFullYear()} {p.name}
        </span>
        <Social />
      </div>
    </footer>
  );
}
