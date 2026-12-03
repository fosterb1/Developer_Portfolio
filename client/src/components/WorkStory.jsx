import React from 'react';

const HIGHLIGHTS = [
  {
    icon: 'fa-layer-group',
    number: '01',
    title: 'Software that solves real problems',
    text: 'Explore web applications, APIs, and tools designed around useful experiences.',
    action: 'Explore applications',
    target: 'projects',
  },
  {
    icon: 'fa-chart-line',
    number: '02',
    title: 'Data that tells a story',
    text: 'Discover analytics, business intelligence, and practical reporting work.',
    action: 'See the work',
    target: 'projects',
  },
  {
    icon: 'fa-lightbulb',
    number: '03',
    title: 'Ideas beyond the usual',
    text: 'From automation to language tooling, I enjoy building what I wish already existed.',
    action: 'Meet the builder',
    target: 'about',
  },
];

export default function WorkStory() {
  const explore = (id) => {
    const section = document.getElementById(id);
    section?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  return (
    <section className="portfolio-story" aria-labelledby="portfolio-story-heading">
      <div className="container">
        <div className="portfolio-story-head">
          <p className="portfolio-eyebrow">A little more than a résumé</p>
          <h2 id="portfolio-story-heading">Curiosity meets practical engineering.</h2>
          <p>Great portfolios shouldn't make you dig for the interesting bits. Start with the kind of problem you care about.</p>
        </div>
        <div className="portfolio-story-grid">
          {HIGHLIGHTS.map((item) => (
            <article className="portfolio-story-card" key={item.number}>
              <span className="portfolio-story-number">{item.number}</span>
              <div className="portfolio-story-icon"><i className={'fas ' + item.icon} aria-hidden="true" /></div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <button type="button" onClick={() => explore(item.target)}>{item.action} <i className="fas fa-arrow-right" aria-hidden="true" /></button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
