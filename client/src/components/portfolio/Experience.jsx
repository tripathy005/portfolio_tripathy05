import React from 'react';
import SectionTitle from '../common/SectionTitle.jsx';

export default function Experience({ experience }) {
  return (
    <section id="experience" className="section">
      <div className="container">
        <SectionTitle
          title="Professional experience"
          desc="Internships and hands-on engineering experience."
        />
        {experience.map((x, i) => (
          <article className="experience-row" key={i}>
            <div className="company">
              <>
                {x.logo?.url && <img src={x.logo.url} alt={x.company + ' logo'} loading="lazy" />}
              </>
              <div>
                <h3>{x.company}</h3>
                <p>
                  {x.role} · {x.date}
                </p>
              </div>
            </div>
            <p>{x.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
