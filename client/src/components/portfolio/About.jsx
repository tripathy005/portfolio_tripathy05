import React from 'react';

export default function About({ profile: p }) {
  return (
    <section className="section" id="about">
      <div className="container about-grid">
        <div>
          <p className="eyebrow">About me</p>
          <h2>
            Building. Learning.
            <br />
            Always improving.
          </h2>
          <p className="lead">{p.about}</p>
        </div>
        <div id="skills">
          <h3>Technical stack</h3>
          {p.skills.map((s) => (
            <div className="skill-row" key={s.label}>
              <span>{s.label}</span>
              <p>{s.value}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
