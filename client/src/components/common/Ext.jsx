import React from 'react';

export default function Ext({ href, children, className = '' }) {
  return href ? (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ) : null;
}
