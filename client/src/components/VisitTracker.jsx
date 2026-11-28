import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { API_BASE } from '../services/api';

const SESSION_KEY = 'portfolio.analytics.session';

function currentSessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return null; // Privacy settings or unavailable storage: do not track.
  }
}

function referralSource() {
  try {
    const url = new URL(document.referrer);
    if (url.origin === window.location.origin) return 'direct';
    const hostname = url.hostname.toLowerCase();
    return /^[a-z0-9.-]{1,120}$/.test(hostname) ? hostname : 'other';
  } catch {
    return 'direct';
  }
}

function deviceCategory() {
  if (window.matchMedia('(max-width: 640px)').matches) return 'mobile';
  if (window.matchMedia('(max-width: 1024px)').matches) return 'tablet';
  return 'desktop';
}

export default function VisitTracker() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Explicit deployment opt-in; disabled for all previews by default.
    if (import.meta.env.VITE_ANALYTICS_ENABLED !== 'true') return;
    if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;
    if (pathname !== '/' && !/^\/project\/[0-9]{1,12}$/.test(pathname)) return;
    const sessionId = currentSessionId();
    if (!sessionId) return;

    const controller = new AbortController();
    // Analytics must never block, redirect or change the public page.
    fetch(`${API_BASE}/api/analytics/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        path: pathname,
        source: referralSource(),
        device: deviceCategory(),
      }),
      credentials: 'omit',
      keepalive: true,
      signal: controller.signal,
    }).catch(() => { /* Analytics is best-effort. */ });

    return () => controller.abort();
  }, [pathname]);

  return null;
}
