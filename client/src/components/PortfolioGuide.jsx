import { useEffect, useRef, useState } from 'react';
import { TOUR_STOPS, getNextStop } from './portfolioTour';
import './PortfolioGuide.css';

const START = { x: 82, y: 100 };
const OFFSET = 42;
const SAFE_EDGE = 390;
function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export default function PortfolioGuide() {
  const [active, setActive] = useState(true);
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [position, setPosition] = useState(START);
  const [walking, setWalking] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [compact, setCompact] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const arrivalTimer = useRef(null);
  const tourGeneration = useRef(0);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => setReducedMotion(media.matches);
    const onSize = () => setCompact(window.innerWidth < 720);
    onMotion();
    onSize();
    media.addEventListener?.('change', onMotion);
    window.addEventListener('resize', onSize, { passive: true });
    return () => {
      media.removeEventListener?.('change', onMotion);
      window.removeEventListener('resize', onSize);
      window.clearTimeout(arrivalTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!active || !started) return undefined;
    let cancelled = false;
    const generation = ++tourGeneration.current;
    const target = document.getElementById(TOUR_STOPS[step].id);
    window.clearTimeout(arrivalTimer.current);

    if (!target) {
      arrivalTimer.current = window.setTimeout(() => { if (!cancelled) setArrived(true); }, 0);
      return () => { cancelled = true; window.clearTimeout(arrivalTimer.current); };
    }

    // The guide moves only after a visitor explicitly starts or advances it.
    target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });

    const travel = () => {
      if (cancelled || generation !== tourGeneration.current) return;
      const touchTarget = target.querySelector('.portfolio-hero-headline, .section-title, .portfolio-project-search, h2, h1') || target;
      const rect = touchTarget.getBoundingClientRect();
      const width = window.innerWidth;
      const height = window.innerHeight;
      const x = clamp(rect.left + Math.min(rect.width * 0.65, 150), Math.min(SAFE_EDGE, width * 0.5), Math.max(Math.min(SAFE_EDGE, width * 0.5), width - 80));
      const y = clamp(rect.top + Math.min(rect.height * 0.3, 100) + OFFSET, Math.min(245, height * 0.48), height - 105);
      setPosition({ x, y });
      setWalking(!reducedMotion && !compact);
      arrivalTimer.current = window.setTimeout(() => {
        if (cancelled || generation !== tourGeneration.current) return;
        setWalking(false);
        setArrived(true);
        touchTarget.classList.add('portfolio-guide-touched');
      }, reducedMotion || compact ? 80 : 950);
    };
    // Give the requested scroll time to settle without re-running on scroll.
    arrivalTimer.current = window.setTimeout(travel, reducedMotion ? 40 : 420);
    return () => {
      cancelled = true;
      window.clearTimeout(arrivalTimer.current);
      (target.querySelector('.portfolio-hero-headline, .section-title, .portfolio-project-search, h2, h1') || target).classList.remove('portfolio-guide-touched');
    };
  }, [active, started, step, reducedMotion, compact]);

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setActive(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  const close = () => {
    ++tourGeneration.current;
    window.clearTimeout(arrivalTimer.current);
    setActive(false);
    setStarted(false);
    setWalking(false);
  };
  const begin = () => {
    setStep(0);
    setWalking(false);
    setArrived(false);
    setPosition({ x: Math.max(65, window.innerWidth - 95), y: Math.max(140, window.innerHeight - 95) });
    setActive(true);
    setStarted(true);
  };
  const next = () => {
    setWalking(false);
    setArrived(false);
    setStep((previous) => getNextStop(previous));
  };

  return (
    <aside className={'portfolio-guide' + (active ? (started ? ' is-touring' : ' is-welcoming') : '')} aria-label="Portfolio guided tour">
      {!active ? (
        <button type="button" className="portfolio-guide-launch" onClick={() => { setActive(true); setStarted(false); }} aria-label="Open walking portfolio guide welcome message">
          <span className="portfolio-guide-mini" aria-hidden="true"><span className="portfolio-guide-mini-face"><span className="portfolio-guide-mini-eye" /><span className="portfolio-guide-mini-eye" /><span className="portfolio-guide-mini-smile" /></span></span>
          <span className="portfolio-guide-launch-copy"><strong>Meet your guide</strong><small>Tap for a mini tour</small></span>
          <span className="portfolio-guide-launch-arrow" aria-hidden="true">↗</span>
        </button>
      ) : (
        <div className={'portfolio-guide-stage' + (!started ? ' is-waiting' : '')} style={{
          '--guide-x': compact ? '66px' : position.x + 'px',
          '--guide-y': compact ? 'auto' : position.y + 'px',
        }}>
          <div className={'portfolio-guide-avatar' + (walking ? ' is-walking' : '')}
            aria-hidden="true">
            <div className="portfolio-guide-antenna" />
            <div className="portfolio-guide-head">
              <span className="portfolio-guide-eye" /><span className="portfolio-guide-eye" />
              <span className="portfolio-guide-cheek" /><span className="portfolio-guide-cheek" />
              <span className="portfolio-guide-smile" />
            </div>
            <div className="portfolio-guide-body"><span className="portfolio-guide-heart">✦</span></div>
            <div className="portfolio-guide-arms"><span /><span /></div>
            <div className="portfolio-guide-legs"><span /><span /></div>
          </div>
          <div className="portfolio-guide-bubble" role="status" aria-live="polite" aria-atomic="true">
            <div className="portfolio-guide-top">
              <span className="portfolio-guide-progress">{started ? `${step + 1} / ${TOUR_STOPS.length} · ${TOUR_STOPS[step].label}` : 'WELCOME · YOUR LITTLE GUIDE'}</span>
              <button type="button" className="portfolio-guide-close" onClick={close} aria-label="Dismiss portfolio guide">×</button>
            </div>
            <strong>{!started ? 'Akwaaba! 👋' : arrived ? TOUR_STOPS[step].title : 'On my way…'}</strong>
            <p>{!started ? 'I’m your little portfolio guide. Want me to show you around? I’ll walk you through the interesting bits!' : arrived ? TOUR_STOPS[step].description : 'I’m heading to the next stop.'}</p>
            <div className="portfolio-guide-actions">
              <button type="button" onClick={started ? next : begin}>{!started ? 'Show me around' : step === TOUR_STOPS.length - 1 ? 'Start again' : 'Next stop'} <span aria-hidden="true">→</span></button>
              <button type="button" onClick={close}>{started ? 'End tour' : 'Not now'}</button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
