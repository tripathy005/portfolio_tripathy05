import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import SectionTitle from '../common/SectionTitle.jsx';
import ProjectCard from './ProjectCard.jsx';

export default function FeaturedProjects({ projects }) {
  return (
    <section id="projects" className="section">
      <div className="container">
        <SectionTitle
          title="Selected work"
          desc="Projects across full-stack development, frontend and security."
        >
          <Link className="button secondary" to="/projects">
            All projects <ArrowUpRight size={15} />
          </Link>
        </SectionTitle>
        <div className="projects-grid">
          {projects
            .filter((x) => x.featured)
            .slice(0, 3)
            .map((x) => (
              <ProjectCard key={x.slug} project={x} />
            ))}
        </div>
      </div>
    </section>
  );
}
