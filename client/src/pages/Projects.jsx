import React, { useState, useEffect } from 'react';
import { useData } from '../context/DataContext.jsx';
import Navbar from '../components/layout/Navbar.jsx';
import Footer from '../components/layout/Footer.jsx';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import ProjectCard from '../components/portfolio/ProjectCard.jsx';

export default function Projects() {
  const { projects } = useData();
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState('All');
  const results = projects.filter(
    (p) =>
      (filter === 'All' || p.category === filter) &&
      [p.title, p.description, ...p.stack].join(' ').toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <Navbar />
      <main className="section gallery">
        <div className="container">
          <Link className="back" to="/">
            <ArrowLeft size={16} /> Back to home
          </Link>
          <h1>All projects</h1>
          <p className="lead">A collection of applications, experiments and technical projects.</p>
          <div className="gallery-controls">
            <div className="filters" aria-label="Filter projects">
              {['All', 'Full Stack', 'Frontend', 'Backend', 'Other'].map((x) => (
                <button
                  key={x}
                  aria-pressed={filter === x}
                  className={filter === x ? 'selected' : ''}
                  onClick={() => setFilter(x)}
                >
                  {x}
                </button>
              ))}
            </div>
            <label className="search">
              <Search size={17} />
              <input
                aria-label="Search projects"
                placeholder="Search projects"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <p className="small">
            {results.length} {results.length === 1 ? 'project' : 'projects'}
          </p>
          <div className="projects-grid">
            {results.map((p) => (
              <ProjectCard key={p.slug} project={p} />
            ))}
          </div>
          {!results.length && (
            <div className="empty">
              <h3>No matching projects</h3>
              <p>Try another search or category.</p>
              <button
                className="button secondary"
                onClick={() => {
                  setQuery('');
                  setFilter('All');
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
