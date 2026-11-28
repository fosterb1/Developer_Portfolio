// Portable analytics presentation utilities; no browser or database access.
export const formatCount = (value) => Number(value || 0).toLocaleString();
export const sharePercent = (count, total) =>
  Number(total) > 0 ? Math.round(Number(count || 0) / Number(total) * 100) : 0;
export const isUnknownCategory = (value) =>
  !value || ['ZZ', 'Unknown', 'unknown', 'none', 'ZZ / Unknown'].includes(value);

export function summarizeAnalytics(data) {
  const views = Number(data?.pageViews || 0);
  const sessions = Number(data?.sessions || 0);
  const unknownCountries = (data?.countries || [])
    .filter((row) => isUnknownCategory(row.name))
    .reduce((sum, row) => sum + Number(row.views || 0), 0);
  const unknownBrowsers = (data?.browsers || [])
    .filter((row) => isUnknownCategory(row.name))
    .reduce((sum, row) => sum + Number(row.views || 0), 0);
  const taggedViews = (data?.campaigns || [])
    .filter((row) => !isUnknownCategory(row.name))
    .reduce((sum, row) => sum + Number(row.views || 0), 0);
  return {
    views, sessions, unknownCountries, unknownBrowsers, taggedViews,
    knownCountryPercent: views ? 100 - sharePercent(unknownCountries, views) : 0,
    knownBrowserPercent: views ? 100 - sharePercent(unknownBrowsers, views) : 0,
    viewsPerSession: sessions ? (views / sessions).toFixed(2) : '—',
  };
}

export function dailyTimeline(days, rows, now = new Date()) {
  const count = days === 7 ? 7 : 30;
  const totals = new Map((rows || []).map((row) => [row.day, Number(row.views || 0)]));
  const utcToday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Array.from({ length: count }, (_, index) => {
    const day = new Date(utcToday - (count - 1 - index) * 86400000)
      .toISOString().slice(0, 10);
    return { day, views: totals.get(day) || 0 };
  });
}

export function analyticsCsv(data) {
  const sections = ['pages', 'countries', 'regions', 'sources', 'campaigns', 'browsers', 'devices'];
  const rows = [['dimension', 'name', 'page_views']];
  sections.forEach((section) => (data[section] || [])
    .forEach((item) => rows.push([section, item.name, item.views])));
  (data.byDay || []).forEach((item) => rows.push(['daily_utc', item.day, item.views]));
  const safeCell = (value) => {
    const content = String(value ?? '');
    const escaped = /^[=+\-@\t\r]/.test(content) ? "'" + content : content;
    return '"' + escaped.replace(/"/g, '""') + '"';
  };
  return rows.map((row) => row.map(safeCell).join(',')).join('\r\n');
}
