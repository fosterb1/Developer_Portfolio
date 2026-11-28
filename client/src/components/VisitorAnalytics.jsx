import { useEffect, useMemo, useState } from 'react';
import { request } from '../services/api';

const number = (value) => Number(value || 0).toLocaleString();
const percent = (count, total) => total > 0 ? Math.round(Number(count || 0) / total * 100) : 0;
const isUnknown = (value) => !value || ['ZZ', 'Unknown', 'unknown', 'none', 'ZZ / Unknown'].includes(value);
const countryLabel = (code) => {
  if (code === 'ZZ' || !code) return 'Unknown location';
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code;
  } catch { return code; }
};
const displaySource = (source) => {
  if (!source || source === 'direct') return 'Direct / unattributed';
  return source.replace(/^www\./, '');
};
const readablePage = (page) => page === '/' ? 'Homepage' : /^\/project\/\d+$/.test(page) ? 'Project #' + page.split('/')[2] : page;

function Tile({ label, value, detail, icon }) {
  return (
    <article className="cms-insights-tile">
      <div className="cms-insights-tile-top"><span>{label}</span><i className={'fas ' + icon} aria-hidden="true"></i></div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}
function Breakdown({ title, subtitle, rows, total, format = (value) => value, empty = 'No recorded visits yet.', cap = 8 }) {
  const items = (rows || []).slice(0, cap);
  const max = Math.max(1, ...items.map((item) => Number(item.views || 0)));
  return (
    <section className="cms-insights-panel">
      <div className="cms-insights-panel-head"><div><h3>{title}</h3><p>{subtitle}</p></div></div>
      {!items.length ? <p className="cms-insights-empty">{empty}</p> : (
        <ol className="cms-insights-breakdown">
          {items.map((item, i) => (
            <li key={item.name + '-' + i}>
              <div className="cms-insights-line"><span title={item.name} className="cms-insights-item-name">{format(item.name)}</span><span><strong>{number(item.views)}</strong><small> {percent(item.views, total)}%</small></span></div>
              <div className="cms-insights-track" aria-hidden="true"><span style={{ width: percent(item.views, max) + '%' }} /></div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
function Trend({ days, rows }) {
  const timeline = useMemo(() => {
    const counts = new Map((rows || []).map((r) => [r.day, Number(r.views || 0)]));
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    return Array.from({ length: days }, (_, i) => {
      const date = new Date(today.getTime() - (days - 1 - i) * 86400000);
      const day = date.toISOString().slice(0, 10);
      return { day, views: counts.get(day) || 0 };
    });
  }, [days, rows]);
  const width = 700, height = 200, padX = 16, padY = 20;
  const max = Math.max(1, ...timeline.map((d) => d.views));
  const pts = timeline.map((d, i) => {
    const x = padX + (timeline.length === 1 ? 0 : i * (width - padX * 2) / (timeline.length - 1));
    const y = padY + (1 - d.views / max) * (height - padY * 2);
    return [x, y];
  });
  const polyline = pts.map((p) => p.join(',')).join(' ');
  const area = pts.length ? 'M ' + pts.map((p) => p.join(' ')).join(' L ') + ' L ' + pts[pts.length - 1][0] + ' ' + (height - padY) + ' L ' + pts[0][0] + ' ' + (height - padY) + ' Z' : '';
  return (
    <section className="cms-insights-panel cms-insights-wide">
      <div className="cms-insights-panel-head"><div><h3>Traffic over time</h3><p>Daily page views · UTC · last {days} days</p></div><span className="cms-insights-legend"><i></i> Page views</span></div>
      <div className="cms-insights-chart">
        <svg role="img" aria-label={'Page view trend over the last ' + days + ' days'} viewBox="0 0 700 200" preserveAspectRatio="none">
          {[0, 0.25, 0.5, 0.75, 1].map((v) => <line key={v} x1="16" x2="684" y1={20 + v * 160} y2={20 + v * 160} stroke="rgba(197,213,255,0.12)" strokeDasharray="4 6" />)}
          <path d={area} fill="rgba(106,166,255,.13)" />
          <polyline fill="none" stroke="#79b4ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={polyline} vectorEffect="non-scaling-stroke" />
          {timeline.length === 7 && pts.map((p, i) => <circle key={timeline[i].day} cx={p[0]} cy={p[1]} r="4" fill="#a7d6ff"><title>{timeline[i].day + ': ' + number(timeline[i].views) + ' views'}</title></circle>)}
        </svg>
      </div>
      <div className="cms-insights-chart-axis"><span>{timeline[0]?.day}</span><span>{timeline[timeline.length - 1]?.day}</span></div>
      <p className="cms-insights-footnote">Trend is based on recorded page views; zeroes represent days with no recorded events. Times use UTC.</p>
    </section>
  );
}
function CampaignLinks() {
  const base = typeof window === 'undefined' ? '' : window.location.origin + '/';
  const links = [
    { label: 'LinkedIn', source: 'linkedin' },
    { label: 'Facebook', source: 'facebook' }
  ];
  const [copied, setCopied] = useState('');
  async function copyLink(link, label) {
    try { await navigator.clipboard.writeText(link); setCopied(label); }
    catch { setCopied('Unable to copy. Please select the link manually.'); }
  }
  return (
    <section className="cms-insights-panel cms-insights-wide">
      <div className="cms-insights-panel-head"><div><h3>Campaign tracking links</h3><p>Use these URLs in posts to attribute traffic even when social apps strip referrers.</p></div></div>
      <div className="cms-insights-links">
        {links.map(({ label, source }) => {
          const link = base + '?utm_source=' + source + '&utm_campaign=portfolio_launch';
          return <div className="cms-insights-link" key={source}><strong>{label}</strong><input aria-label={label + ' campaign URL'} readOnly value={link} onFocus={(e) => e.target.select()} /><button type="button" onClick={() => copyLink(link, label)} aria-label={'Copy ' + label + ' link'}>Copy</button></div>;
        })}
      </div>
      {copied && <p className="cms-insights-footnote" role="status">{copied === 'LinkedIn' || copied === 'Facebook' ? copied + ' link copied.' : copied}</p>}
    </section>
  );
}
function exportCSV(data) {
  const sections = ['pages','countries','regions','sources','campaigns','browsers','devices'];
  const rows = [['dimension', 'name', 'page_views']];
  sections.forEach((section) => (data[section] || []).forEach((item) => rows.push([section, item.name, item.views])));
  (data.byDay || []).forEach((item) => rows.push(['daily_utc', item.day, item.views]));
  const quoted = rows.map((line) => line.map((item) => '"' + String(item ?? '').replace(/^[=+\-@\t\r]/, "'").replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const blob = new Blob([quoted], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const element = document.createElement('a');
  element.href = url;
  element.download = 'portfolio-analytics-' + data.days + 'd.csv';
  element.click();
  URL.revokeObjectURL(url);
}

export default function VisitorAnalytics({ token }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const result = await request('/api/admin/analytics?days=' + days, { token });
        if (active) setData(result);
      } catch (err) {
        if (active) { setData(null); setError(err.message || 'Analytics could not be loaded.'); }
      } finally { if (active) setLoading(false); }
    }
    load();
    return () => { active = false; };
  }, [days, token, reload]);

  const views = Number(data?.pageViews || 0);
  const sessions = Number(data?.sessions || 0);
  const unknownCountries = (data?.countries || []).filter((r) => isUnknown(r.name)).reduce((n, r) => n + Number(r.views || 0), 0);
  const knownCountryPercent = views ? 100 - percent(unknownCountries, views) : 0;
  const unknownBrowsers = (data?.browsers || []).filter((r) => isUnknown(r.name)).reduce((n, r) => n + Number(r.views || 0), 0);
  const taggedViews = (data?.campaigns || []).filter((r) => !isUnknown(r.name)).reduce((n, r) => n + Number(r.views || 0), 0);
  const topPage = data?.pages?.[0];

  return (
    <div className="cms-insights">
      <header className="cms-insights-header">
        <div><p className="cms-eyebrow">Portfolio intelligence</p><h2 className="cms-section-title">Audience overview</h2><p className="cms-insights-muted">Understand where your portfolio traffic comes from and which projects get attention.</p></div>
        <div className="cms-insights-actions">
          <label htmlFor="analytics-period">Period</label>
          <select id="analytics-period" value={days} onChange={(e) => setDays(Number(e.target.value))}><option value={7}>7 days</option><option value={30}>30 days</option></select>
          <button className="btn btn-secondary" type="button" disabled={loading} onClick={() => setReload((n) => n + 1)}>Refresh</button>
          <button className="btn btn-secondary" type="button" disabled={!data || loading} onClick={() => exportCSV(data)}>Export CSV</button>
        </div>
      </header>
      {loading && <p role="status" className="cms-state">Updating visitor insights…</p>}
      {error && <div role="alert" className="cms-alert cms-alert--error">{error}</div>}
      {!loading && data && <>
        <div className="cms-insights-tiles">
          <Tile label="Page views" value={number(views)} detail="Tracked public page loads" icon="fa-eye" />
          <Tile label="Estimated sessions" value={number(sessions)} detail="Browser-tab sessions, not people" icon="fa-users" />
          <Tile label="Views / session" value={sessions ? (views / sessions).toFixed(2) : '—'} detail="Views divided by estimated sessions" icon="fa-layer-group" />
          <Tile label="Tagged campaign views" value={number(taggedViews)} detail={percent(taggedViews, views) + '% of tracked page views'} icon="fa-bullhorn" />
        </div>
        <div className="cms-insights-grid">
          <Trend days={days} rows={data.byDay || []} />
          <section className="cms-insights-panel">
            <div className="cms-insights-panel-head"><div><h3>Data coverage</h3><p>How complete is the recorded visit metadata?</p></div></div>
            <div className="cms-insights-quality"><div><span>Known country</span><strong>{knownCountryPercent}%</strong></div><div className="cms-insights-track"><span style={{ width: knownCountryPercent + '%' }}/></div></div>
            <div className="cms-insights-quality"><div><span>Known browser family</span><strong>{views ? 100 - percent(unknownBrowsers, views) : 0}%</strong></div><div className="cms-insights-track"><span style={{ width: (views ? 100 - percent(unknownBrowsers, views) : 0) + '%' }}/></div></div>
            {unknownCountries > 0 && <p className="cms-insights-warning">Location missing for {number(unknownCountries)} of {number(views)} views. “ZZ / Unknown” means the server did not have a usable country/region value; it does not mean visitors came from one country. Earlier visits cannot be backfilled.</p>}
            <p className="cms-insights-footnote">Location depends on hosting network headers. Browser and campaign fields only exist for visits recorded after their introduction.</p>
          </section>
          <Breakdown title="Popular pages" subtitle="Which pages visitors actually open" rows={data.pages} total={views} format={readablePage} />
          <Breakdown title="Audience by country" subtitle="Approximate network country, not residence" rows={data.countries} total={views} format={countryLabel} />
          <Breakdown title="Regional breakdown" subtitle="Country / region codes from hosting metadata" rows={data.regions} total={views} format={(v) => v === 'ZZ / Unknown' ? 'Unknown region' : v} />
          <Breakdown title="Traffic sources" subtitle="Referrer hosts and tagged social sources" rows={data.sources} total={views} format={displaySource} />
          <Breakdown title="Campaign performance" subtitle="Campaign-tagged visits from your post links" rows={data.campaigns} total={views} format={(v) => v === 'none' ? 'Not tagged' : v} />
          <Breakdown title="Devices" subtitle="Screen-based device categories" rows={data.devices} total={views} format={(v) => v.charAt(0).toUpperCase() + v.slice(1)} />
          <Breakdown title="Browser families" subtitle="Coarse categories, not device fingerprints" rows={data.browsers} total={views} format={(v) => v.charAt(0).toUpperCase() + v.slice(1)} />
          <section className="cms-insights-panel">
            <div className="cms-insights-panel-head"><div><h3>At a glance</h3><p>Quick interpretation of your current records</p></div></div>
            <div className="cms-insights-highlights">
              <p><span>Most viewed</span><strong>{topPage ? readablePage(topPage.name) + ' · ' + number(topPage.views) + ' views' : 'No pages yet'}</strong></p>
              <p><span>Campaign attribution</span><strong>{taggedViews ? number(taggedViews) + ' tagged page views' : 'No tagged campaign traffic yet'}</strong></p>
              <p><span>Region accuracy</span><strong>{knownCountryPercent ? knownCountryPercent + '% with known country' : 'No known country data yet'}</strong></p>
            </div>
          </section>
          <CampaignLinks />
        </div>
        <p className="cms-insights-footnote">Privacy and accuracy: anonymous and approximate. No verified human identities, IP addresses, city-level location, session duration, bounce rate, or conversions are measured. Repeated visits, bots and blockers can affect counts.</p>
      </>}
    </div>
  );
}
