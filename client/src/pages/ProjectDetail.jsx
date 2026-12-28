import React from 'react';
import { useData } from '../context/DataContext.jsx';
import Navbar from '../components/layout/Navbar.jsx';
import Footer from '../components/layout/Footer.jsx';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import ScreenshotCarousel, {
  projectScreenshots,
} from '../components/portfolio/ScreenshotCarousel.jsx';
import Ext from '../components/common/Ext.jsx';

export default function ProjectDetail() {
  const { slug } = useParams(),
    { projects } = useData(),
    p = projects.find((x) => x.slug === slug);
  return (
    <>
      <Navbar />
      <main className="section">
        <div className="container detail">
          <Link className="back" to="/projects">
            <ArrowLeft size={16} /> All projects
          </Link>
          {p ? (
            <>
              <p className="eyebrow">{p.category}</p>
              <h1>{p.title}</h1>
              <p className="lead">{p.description}</p>
              <div className="actions">
                <Ext href={p.github} className="button primary">
                  GitHub <ArrowUpRight size={16} />
                </Ext>
                <Ext href={p.demo} className="button secondary">
                  Live demo <ArrowUpRight size={16} />
                </Ext>
              </div>
              <ScreenshotCarousel
                key={p.slug}
                images={projectScreenshots(p)}
                title={p.title}
                large
              />
              <div className="detail-content">
                <h2>Overview</h2>
                <p>{p.details || p.description}</p>
                <h3>Technology stack</h3>
                <div className="filters">
                  {p.stack.map((x) => (
                    <span key={x}>{x}</span>
                  ))}
                </div>
                {p.features.length > 0 && (
                  <>
                    <h3>Key features</h3>
                    <ul>
                      {p.features.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="empty">
              <h2>Project not found</h2>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
