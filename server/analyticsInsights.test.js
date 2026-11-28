const test = require('node:test');
const assert = require('node:assert/strict');

const helpersPromise = import('../client/src/components/analyticsInsights.js');

test('summary distinguishes 7 views, 6 sessions, and missing geo metadata', async () => {
  const { summarizeAnalytics } = await helpersPromise;
  const summary = summarizeAnalytics({
    pageViews: 7, sessions: 6,
    countries: [{name: 'ZZ', views: 7}],
    browsers: [{name: 'unknown', views: 7}],
    campaigns: [{name: 'none', views: 7}],
  });
  assert.equal(summary.viewsPerSession, '1.17');
  assert.equal(summary.knownCountryPercent, 0);
  assert.equal(summary.knownBrowserPercent, 0);
  assert.equal(summary.taggedViews, 0);
  assert.equal(summary.unknownCountries, 7);
});

test('summary counts tagged outreach and known regions without claiming people', async () => {
  const { summarizeAnalytics } = await helpersPromise;
  const summary = summarizeAnalytics({
    pageViews: 10, sessions: 4,
    countries: [{ name:'GH', views: 6 }, { name:'ZZ', views: 4 }],
    browsers: [{ name:'chrome', views: 9 }, { name:'unknown', views: 1 }],
    campaigns: [{ name:'portfolio_launch', views: 3 }, { name:'none', views: 7 }],
  });
  assert.equal(summary.knownCountryPercent, 60);
  assert.equal(summary.knownBrowserPercent, 90);
  assert.equal(summary.taggedViews, 3);
  assert.equal(summary.viewsPerSession, '2.50');
});

test('UTC trend fills missing dates with zeros in chronological order', async () => {
  const { dailyTimeline } = await helpersPromise;
  const result = dailyTimeline(7, [{day:'2026-11-28',views:7}], new Date('2026-11-28T21:30:00Z'));
  assert.equal(result.length, 7);
  assert.equal(result[0].day, '2026-11-22');
  assert.equal(result[0].views, 0);
  assert.deepEqual(result.at(-1), {day:'2026-11-28',views:7});
});

test('aggregated CSV escapes text and spreadsheet formulas', async () => {
  const { analyticsCsv } = await helpersPromise;
  const csv = analyticsCsv({
    pages: [{ name:'/project/9', views:1 }],
    sources: [{ name:'=HYPERLINK("bad")', views:2 }],
    byDay: [{day:'2026-11-28',views:7}],
  });
  assert.match(csv, /"pages","\/project\/9","1"/);
  assert.match(csv, /"'=HYPERLINK\(""bad""\)"/);
  assert.match(csv, /"daily_utc","2026-11-28","7"/);
  assert.equal(csv.includes('sessionId'), false);
});

test('empty data has no fake engagement and no session-based identity', async () => {
  const { summarizeAnalytics } = await helpersPromise;
  const r = summarizeAnalytics(null);
  assert.equal(r.viewsPerSession, '—');
  assert.equal(r.knownCountryPercent, 0);
  assert.equal(r.knownBrowserPercent, 0);
});
