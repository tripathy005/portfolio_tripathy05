import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import SectionTitle from '../common/SectionTitle.jsx';
import ProjectCard from './ProjectCard.jsx';
import useDesktopViewport from '../../hooks/useDesktopViewport.js';

export default function FeaturedProjects({ projects }) {
  const featured = projects.filter((project) => project.featured).slice(0, 3);
  const desktop = useDesktopViewport();
  const track = useRef(null);
  const [availability, setAvailability] = useState({ previous: false, next: false });

  function updateAvailability() {
    const el = track.current;
    if (!el) return;
    const previous = el.scrollLeft > 2;
    const next = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setAvailability((current) =>
      current.previous === previous && current.next === next ? current : { previous, next },
    );
  }

  useEffect(() => {
    const el = track.current;
    if (desktop || !el) return;
    updateAvailability();
    const observer = new ResizeObserver(updateAvailability);
    observer.observe(el);
    return () => observer.disconnect();
  }, [desktop, featured.length]);

  function move(direction) {
    const el = track.current;
    const card = el?.firstElementChild;
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const step = card.getBoundingClientRect().width + gap;
    el.scrollBy({
      left: step * direction,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }

  return (
    <section id="projects" className="section">
      <div className="container">
        <SectionTitle
          title="Selected work"
          desc="Projects across full-stack development, frontend and security."
        >
          <div className="featured-actions">
            <Link className="button secondary" to="/projects">
              All projects <ArrowUpRight size={15} />
            </Link>
            {!desktop && featured.length > 1 && (
              <div className="featured-controls" aria-label="Browse selected projects">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Previous project"
                  disabled={!availability.previous}
                  onClick={() => move(-1)}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Next project"
                  disabled={!availability.next}
                  onClick={() => move(1)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </div>
        </SectionTitle>
        <div
          className="projects-grid featured-projects"
          ref={track}
          onScroll={updateAvailability}
          role={!desktop ? 'region' : undefined}
          aria-label={!desktop ? 'Swipe to browse selected projects' : undefined}
          tabIndex={!desktop && featured.length > 1 ? 0 : undefined}
        >
          {featured.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      </div>
    </section>
  );
}
