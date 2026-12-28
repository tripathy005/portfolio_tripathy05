import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Code2 } from 'lucide-react';
import ScreenshotCarousel, { projectScreenshots } from './ScreenshotCarousel.jsx';

export default function ProjectCard({ project: p }) {
  const images = projectScreenshots(p);
  return (
    <article className="project-card">
      {images.length ? (
        <ScreenshotCarousel images={images} title={p.title} />
      ) : (
        <Link to={'/projects/' + p.slug} className="project-cover">
          <span>{p.category}</span>
          <Code2 className="project-symbol" size={36} strokeWidth={1.2} />
          <h3>{p.title}</h3>
        </Link>
      )}
      <div className="project-copy">
        {images.length > 0 && <h3>{p.title}</h3>}
        <p>{p.description}</p>
        <div className="tech">{p.stack.join(' · ')}</div>
        <Link className="text-link" to={'/projects/' + p.slug}>
          View case study <ArrowUpRight size={16} />
        </Link>
      </div>
    </article>
  );
}
