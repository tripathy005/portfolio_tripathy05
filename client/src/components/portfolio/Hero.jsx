import React from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import Social from '../common/Social.jsx';

export default function Hero({ profile: p }) {
  const resume = p.resumeAsset?.url || p.resumeUrl;
  return (
    <section className="hero">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">{p.role}</p>
          <h1>
            {p.name.split(' ').slice(0, -1).join(' ')}
            <br />
            {p.name.split(' ').at(-1)}
          </h1>
          <p className="lead">{p.intro}</p>
          <div className="actions">
            {resume ? (
              <a className="button primary" href={p.resumeAsset ? '/api/resume' : resume} download>
                Download resume <Download size={17} />
              </a>
            ) : (
              <button className="button primary" disabled title="Resume not uploaded yet">
                Download resume <Download size={17} />
              </button>
            )}
            <Link className="button secondary" to="/#contact">
              Contact me
            </Link>
          </div>
          <Social />
        </div>
        <div className="portrait">
          <img
            src={p.portraitUrl || '/portrait.webp'}
            alt={p.name + ' in a black T-shirt with folded arms'}
            fetchPriority="high"
          />
        </div>
      </div>
    </section>
  );
}
