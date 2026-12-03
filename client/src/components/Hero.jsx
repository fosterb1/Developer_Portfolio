import React, { useEffect, useState } from 'react';
import { useProfile } from '../state/ProfileContext';
import { API_BASE } from '../services/api';

const LENSES = [
  {
    id: 'build', title: 'I build', icon: 'fa-code',
    lead: 'Products people can actually use.',
    detail: 'Full-stack applications, accessible experiences, and APIs built to solve the problem—not just show off the stack.',
    tag: 'BUILD / 01',
  },
  {
    id: 'analyze', title: 'I analyze', icon: 'fa-chart-line',
    lead: 'Clarity from complicated data.',
    detail: 'I connect financial thinking with dashboards, reporting, and automation so decisions are grounded in evidence.',
    tag: 'ANALYZE / 02',
  },
  {
    id: 'invent', title: 'I experiment', icon: 'fa-flask',
    lead: 'Ideas worth exploring.',
    detail: 'From developer tooling to Kasa, a Twi-first programming language in development, I enjoy building beyond the obvious.',
    tag: 'EXPLORE / 03',
  },
];

const Hero = () => {
  const { profile } = useProfile();
  const [activeLens, setActiveLens] = useState('build');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(true);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(mediaQuery.matches);
    update();
    mediaQuery.addEventListener?.('change', update);
    return () => mediaQuery.removeEventListener?.('change', update);
  }, []);

  if (!profile) return null;

  const imageUrl = (value) => {
    if (!value) return '';
    return value.startsWith('http') || value.startsWith('/assets') ? value : API_BASE + value;
  };
  const jumpTo = (id) => document.getElementById(id)?.scrollIntoView({
    behavior: prefersReducedMotion ? 'auto' : 'smooth',
  });
  const name = profile.name || 'Foster Boadi';
  const active = LENSES.find((lens) => lens.id === activeLens) || LENSES[0];
  // Video is opt-in via the existing CMS. Do not load a large third-party
  // video by default; retain the profile's custom background if configured.
  const videoUrl = profile.heroVideoUrl;

  return (
    <section id="home" className="hero-section portfolio-hero" aria-labelledby="portfolio-hero-heading">
      {videoUrl && !prefersReducedMotion && (
        <div className="hero-video-layer" aria-hidden="true">
          <video key={videoUrl} autoPlay muted loop playsInline preload="none" tabIndex={-1}>
            <source src={videoUrl} type="video/mp4" />
          </video>
        </div>
      )}
      <div className="portfolio-hero-glow" aria-hidden="true" />
      <div className="container hero-container">
        <div className="hero-content portfolio-hero-layout">
          <div className="hero-text portfolio-hero-copy">
            <p className="portfolio-hero-kicker"><span className="portfolio-hello-dot" aria-hidden="true" /> SOFTWARE · DATA · CREATIVE ENGINEERING</p>
            <p className="portfolio-hero-overline">Hi, I'm {name}.</p>
            <h1 id="portfolio-hero-heading" className="portfolio-hero-headline">
              I make <span>complex</span><br />
              feel <em>simple.</em>
            </h1>
            <p className="portfolio-hero-summary">
              {profile.title || 'Full-Stack Developer & Financial Analytics Specialist'}
              <span className="portfolio-summary-divider" aria-hidden="true">/</span>
              <span>Building the bridge between technology and business.</span>
            </p>
            <p className="portfolio-hero-description">{profile.heroBio || 'I build useful software, thoughtful automations, and data-driven solutions.'}</p>

            <div className="portfolio-hero-actions">
              <button className="portfolio-action-primary" type="button" onClick={() => jumpTo('projects')}>
                Explore my work <i className="fas fa-arrow-up-right-from-square" aria-hidden="true" />
              </button>
              <button className="portfolio-action-secondary" type="button" onClick={() => jumpTo('contact')}>
                Let's talk <i className="fas fa-arrow-right" aria-hidden="true" />
              </button>
              {profile.resumeUrl && (
                <a className="portfolio-resume-link" href={imageUrl(profile.resumeUrl)} target="_blank" rel="noopener noreferrer">
                  <i className="fas fa-file-arrow-down" aria-hidden="true" /> Résumé
                </a>
              )}
            </div>

            <div className="portfolio-hero-lenses">
              <p className="portfolio-lens-label">Three ways I approach problems</p>
              <div className="portfolio-lens-buttons" role="group" aria-label="Explore what I do">
                {LENSES.map((lens) => (
                  <button type="button" key={lens.id} className={'portfolio-lens-button' + (activeLens === lens.id ? ' is-active' : '')}
                    aria-pressed={activeLens === lens.id} onClick={() => setActiveLens(lens.id)}>
                    <i className={'fas ' + lens.icon} aria-hidden="true" /> {lens.title}
                  </button>
                ))}
              </div>
              <div className="portfolio-lens-panel" aria-live="polite" aria-atomic="true">
                <span className="portfolio-lens-index">{active.tag}</span>
                <strong>{active.lead}</strong>
                <p>{active.detail}</p>
              </div>
            </div>

            <div className="portfolio-hero-social" aria-label="Social profiles">
              <span>FIND ME ON</span>
              {profile.linkedin && <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><i className="fab fa-linkedin-in" aria-hidden="true" /></a>}
              {profile.github && <a href={profile.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><i className="fab fa-github" aria-hidden="true" /></a>}
              {profile.twitter && <a href={profile.twitter} target="_blank" rel="noopener noreferrer" aria-label="Twitter"><i className="fab fa-twitter" aria-hidden="true" /></a>}
              {profile.facebook && <a href={profile.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><i className="fab fa-facebook-f" aria-hidden="true" /></a>}
            </div>
          </div>
          <div className="portfolio-hero-visual">
            <div className="portfolio-hero-orbit" aria-hidden="true"><span /><span /></div>
            <div className="portfolio-portrait-frame">
              <img src={profile.profileImage ? imageUrl(profile.profileImage) : '/assets/foster.jpg'}
                alt={name + ', software and analytics professional'} className="portfolio-portrait-photo" fetchPriority="high" />
            </div>
            <div className="portfolio-visual-tag portfolio-visual-tag-top"><span className="portfolio-tag-icon"><i className="fas fa-terminal" aria-hidden="true" /></span><span>BUILDING WHAT'S NEXT<small>ideas → working software</small></span></div>
            <div className="portfolio-visual-tag portfolio-visual-tag-bottom"><span className="portfolio-live-dot" aria-hidden="true" /><span>Curious by nature.<small>Practical by design.</small></span></div>
            <span className="portfolio-visual-coordinate" aria-hidden="true">EST. IN CURIOSITY / MADE TO MATTER</span>
          </div>
        </div>
        <div className="portfolio-hero-bottom"><span>SCROLL TO EXPLORE</span><span className="portfolio-scroll-line" aria-hidden="true" /></div>
      </div>
    </section>
  );
};

export default Hero;
