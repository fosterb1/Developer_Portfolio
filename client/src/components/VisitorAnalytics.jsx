import { useEffect, useState } from 'react';
import { request } from '../services/api';

function Metric({ label, value }) {
  return (
    <div className="cms-analytics-metric">
      <p>{label}</p>
      <strong>{Number(value || 0).toLocaleString()}</strong>
    </div>
  );
}

function Breakdown({ title, rows, emptyText }) {
  const max = Math.max(1, ...rows.map((row) => row.views));
  return (
    <section className="cms-analytics-panel">
      <h3>{title}</h3>
      {!rows.length ? <p>{emptyText}</p> : (
        <ul className="cms-analytics-list">
          {rows.map((row) => (
            <li key={row.name}>
              <div className="cms-analytics-label">
                <span title={row.name}>{row.name}</span>
                <strong>{row.views.toLocaleString()}</strong>
              </div>
              <div className="cms-analytics-bar" aria-hidden="true">
                <span style={{ width: `${Math.round(row.views / max * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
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
        const result = await request(`/api/admin/analytics?days=${days}`, { token });
        if (active) setData(result);
      } catch (err) {
        if (active) {
          setData(null);
          setError(err.message || 'Analytics could not be loaded.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [days, token, reload]);

  return (
    <div className="cms-analytics">
      <div className="cms-subheader">
        <div>
          <p className="cms-eyebrow">Site activity</p>
          <h2 className="cms-section-title">Visitor analytics</h2>
          <p>Anonymous page views and estimated browser sessions. No personal identities or IP addresses are recorded.</p>
        </div>
        <div className="cms-analytics-actions">
          <label htmlFor="analytics-period">Period</label>
          <select id="analytics-period" value={days} onChange={(event) => setDays(Number(event.target.value))}>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
          </select>
          <button type="button" className="btn btn-secondary" onClick={() => setReload((value) => value + 1)}>
            Refresh
          </button>
        </div>
      </div>

      {loading && <p role="status" className="cms-state">Loading analytics…</p>}
      {error && <div role="alert" className="cms-alert cms-alert--error">{error}</div>}
      {!loading && data && (
        <>
          <div className="cms-analytics-metrics">
            <Metric label="Page views" value={data.pageViews} />
            <Metric label="Estimated sessions" value={data.sessions} />
          </div>
          <p className="cms-analytics-note">
            Sessions are per browser tab session, not verified people. Refreshes are de-duplicated within 30 seconds.
            Traffic from bots, privacy tools or blocked requests may affect results. Countries and regions are approximate, based on hosting network metadata; missing values show Unknown.
          </p>
          <div className="cms-analytics-grid">
            <Breakdown title="Popular pages" rows={data.pages || []} emptyText="No page views recorded yet." />
            <Breakdown title="Visitor countries" rows={data.countries || []} emptyText="No country data yet. Older visits may be unknown." />
            <Breakdown title="Country / region" rows={data.regions || []} emptyText="No region data yet. Region depends on Vercel availability." />
            <Breakdown title="Social and referral sources" rows={data.sources || []} emptyText="No referral data yet." />
            <Breakdown title="Campaigns" rows={data.campaigns || []} emptyText="No tagged campaign visits yet." />
            <Breakdown title="Browsers" rows={data.browsers || []} emptyText="No browser data yet." />
            <Breakdown title="Devices" rows={data.devices || []} emptyText="No device data yet." />
            <section className="cms-analytics-panel">
              <h3>Daily page views</h3>
              {(data.byDay || []).length === 0 ? <p>No visits recorded yet.</p> : (
                <div className="cms-analytics-days">
                  {(data.byDay || []).map((day) => (
                    <div key={day.day}>
                      <time dateTime={day.day}>{day.day}</time>
                      <strong>{day.views.toLocaleString()}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
