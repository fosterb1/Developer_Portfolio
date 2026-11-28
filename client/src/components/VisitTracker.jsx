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

const CAMPAIGN_KEY = 'portfolio.analytics.campaign';
function campaignDetails(search) {
  try {
    const params = new URLSearchParams(search);
    let source = params.get('utm_source');
    let campaign = params.get('utm_campaign');
    if (source && !/^[a-z0-9.-]{1,120}$/i.test(source)) source = null;
    if (campaign && !/^[a-z0-9_-]{1,40}$/i.test(campaign)) campaign = null;
    if (source || campaign) {
      const details = {
        source: source || referralSource(),
        campaign: campaign || 'none',
      };
      sessionStorage.setItem(CAMPAIGN_KEY, JSON.stringify(details));
      return details;
    }
    const stored = sessionStorage.getItem(CAMPAIGN_KEY);
    if (stored) {
      const details = JSON.parse(stored);
      if (/^[a-z0-9.-]{1,120}$/i.test(details.source) &&
          /^[a-z0-9_-]{1,40}$/i.test(details.campaign)) return details;
    }
  } catch { /* Private mode or storage disabled: fall back to referrer. */ }
  return { source: referralSource(), campaign: 'none' };
}

function browserCategory() {
  const ua = navigator.userAgent || '';
  if (/Edg\//.test(ua)) return 'edge';
  if (/OPR\//.test(ua)) return 'opera';
  if (/Firefox\//.test(ua)) return 'firefox';
  if (/Chrome\//.test(ua) || /CriOS\//.test(ua)) return 'chrome';
  if (/Safari\//.test(ua)) return 'safari';
  return 'other';
}

function deviceCategory() {
  if (window.matchMedia('(max-width: 640px)').matches) return 'mobile';
  if (window.matchMedia('(max-width: 1024px)').matches) return 'tablet';
  return 'desktop';
}

export default function VisitTracker() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    // Explicit deployment opt-in; disabled for all previews by default.
    if (import.meta.env.VITE_ANALYTICS_ENABLED !== 'true') return;
    if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;
    if (pathname !== '/' && !/^\/project\/[0-9]{1,12}$/.test(pathname)) return;
    const sessionId = currentSessionId();
    if (!sessionId) return;

    const controller = new AbortController();
    const attribution = campaignDetails(search);
    // Analytics must never block, redirect or change the public page.
    fetch(`${API_BASE}/api/analytics/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        path: pathname,
        source: attribution.source,
        campaign: attribution.campaign,
        device: deviceCategory(),
        browser: browserCategory(),
      }),
      credentials: 'omit',
      keepalive: true,
      signal: controller.signal,
    }).catch(() => { /* Analytics is best-effort. */ });

    return () => controller.abort();
  }, [pathname, search]);

  return null;
}
