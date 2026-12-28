import React from 'react';

export default function Credentials({ profile: p }) {
  return (
    <section className="section" id="education">
      <div className="container credentials">
        <div>
          <h3>Education</h3>
          {p.education.map((x, i) => (
            <div key={i}>
              <b>{x.title}</b>
              <p>{x.detail}</p>
            </div>
          ))}
        </div>
        <div>
          <h3>Certifications</h3>
          {p.certifications.map((x) => (
            <p key={x}>{x}</p>
          ))}
        </div>
        <div>
          <h3>Achievements</h3>
          {p.achievements.map((x) => (
            <p key={x}>{x}</p>
          ))}
        </div>
      </div>
    </section>
  );
}
