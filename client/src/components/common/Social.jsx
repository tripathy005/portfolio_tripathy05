import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Github, Linkedin, Mail } from 'lucide-react';
import { useData } from '../../context/DataContext.jsx';
import Ext from './Ext.jsx';

export default function Social() {
  const { profile: p } = useData();
  return (
    <div className="social">
      <Ext href={p.github}>
        <Github size={17} /> GitHub
      </Ext>
      <Ext href={p.linkedin}>
        <Linkedin size={17} /> LinkedIn
      </Ext>
      <Link to="/#contact">
        <Mail size={17} /> Contact
      </Link>
    </div>
  );
}
