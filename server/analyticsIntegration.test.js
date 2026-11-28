const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

// Intercept only this module's database dependency. No network, disk database,
// production credentials or external packages are required.
function loadStoreWithFakeDb(execute) {
  const dbPath = require.resolve('./db');
  const storePath = require.resolve('./analyticsStore');
  const originalLoad = Module._load;
  delete require.cache[storePath];
  Module._load = function(request, parent, isMain) {
    if (request === './db' && parent?.filename === storePath) {
      return { client: { execute } };
    }
    return originalLoad.apply(this, arguments);
  };
  try {
    return require('./analyticsStore');
  } finally {
    Module._load = originalLoad;
    delete require.cache[storePath];
  }
}

test('recordEvent uses parameterized values, creates table and caps daily writes', async () => {
  const calls = [];
  const { recordEvent } = loadStoreWithFakeDb(async (statement) => {
    calls.push(statement);
    return { rows: typeof statement === "string" && statement.startsWith("PRAGMA") ? ["country", "region", "browser", "campaign"].map(name => ({ name })) : [], rowsAffected: 1 };
  });
  const event = {
    sessionId: '12345678-1234-4234-a234-123456789abc',
    path: '/project/42',
    source: 'github.com',
    device: 'desktop',
  };
  assert.equal(await recordEvent(event), true);
  assert.equal(calls.length, 4);
  assert.match(calls[0], /CREATE TABLE IF NOT EXISTS visitor_events/);
  assert.match(calls[1], /PRAGMA table_info/);
  assert.match(calls[2], /CREATE INDEX IF NOT EXISTS/);
  assert.match(calls[3].sql, /NOT EXISTS/);
  assert.match(calls[2].sql, /COUNT\(\*\)/);
  assert.match(calls[2].sql, /< 2000/);
  assert.deepEqual(calls[3].args, [
    event.sessionId, event.path, event.source, event.device, "ZZ", "Unknown", "unknown", "none", event.sessionId, event.path,
  ]);
  assert.doesNotMatch(calls[2].sql, /github\.com/);
});

test('recordEvent reports suppressed duplicates without a second write', async () => {
  const { recordEvent } = loadStoreWithFakeDb(async (statement) => {
    return { rows: [], rowsAffected: typeof statement === "object" && /INSERT INTO visitor_events/.test(statement.sql) ? 0 : 1 };
  });
  assert.equal(await recordEvent({
    sessionId: '12345678-1234-4234-a234-123456789abc',
    path: '/', source: 'direct', device: 'mobile',
  }), false);
});

test('admin report returns aggregates, never session identifiers', async () => {
  const calls = [];
  const { getAnalytics } = loadStoreWithFakeDb(async (query) => {
    calls.push(query);
    if (typeof query === 'string') return { rows: [] };
    if (/CREATE TABLE/.test(query)) return { rows: [] };
    if (/pageViews/.test(query.sql)) return { rows: [{ pageViews: 9, sessions: 4 }] };
    if (/AS day/.test(query.sql)) return { rows: [{ day: '2026-11-28', views: 9 }] };
    if (/path AS name/.test(query.sql)) return { rows: [{ name: '/', views: 6 }] };
    if (/device AS name/.test(query.sql)) return { rows: [{ name: 'mobile', views: 6 }] };
    if (/source AS name/.test(query.sql)) return { rows: [{ name: 'direct', views: 6 }] };
    if (/country AS name/.test(query.sql)) return { rows: [{ name: 'GH', views: 5 }] };
    if (/region AS name/.test(query.sql)) return { rows: [{ name: 'GH / AA', views: 3 }] };
    if (/browser AS name/.test(query.sql)) return { rows: [{ name: 'chrome', views: 7 }] };
    if (/campaign AS name/.test(query.sql)) return { rows: [{ name: 'portfolio_launch', views: 4 }] };
    return { rows: [] };
  });
  const result = await getAnalytics({ days: 7 });
  assert.equal(result.pageViews, 9);
  assert.equal(result.sessions, 4);
  assert.deepEqual(result.pages, [{ name: '/', views: 6 }]);
  assert.equal(result.byDay[0].day, '2026-11-28');
  assert.equal(result.countries[0].name, 'GH');
  assert.equal(result.regions[0].name, 'GH / AA');
  assert.equal(result.browsers[0].name, 'chrome');
  assert.equal(result.campaigns[0].name, 'portfolio_launch');
  assert.equal(JSON.stringify(result).includes('sessionId'), false);
  assert.equal(calls.filter((q) => q && typeof q === 'object' && q.args)
    .every((q) => q.args[0] === '-7 days'), true);
});

test('pruneOldEvents uses retention window and never alters legacy tables', async () => {
  const calls = [];
  const { pruneOldEvents } = loadStoreWithFakeDb(async (query) => {
    calls.push(typeof query === 'string' ? query : query.sql);
    return { rows: [], rowsAffected: 0 };
  });
  await pruneOldEvents();
  assert.match(calls.at(-1), /DELETE FROM visitor_events WHERE recorded_at/);
  assert.match(calls.at(-1), /'-30 days'/);
  assert.equal(calls.some((sql) => /DELETE FROM (projects|users|profile|skills)/.test(sql)), false);
});
