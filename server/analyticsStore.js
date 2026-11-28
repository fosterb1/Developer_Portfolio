const { client } = require("./db");
const { validateEvent } = require("./analyticsValidation");

// Minimal, cookieless analytics. Session identifiers are random and expire
// when the browser tab session ends. No IPs, precise locations or user agents.
let initialization;
function ensureAnalyticsTable() {
  if (!initialization) {
    initialization = client.execute(`
      CREATE TABLE IF NOT EXISTS visitor_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        recorded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        session_id TEXT NOT NULL,
        path TEXT NOT NULL,
        source TEXT NOT NULL,
        device TEXT NOT NULL,
        country TEXT NOT NULL DEFAULT 'ZZ',
        region TEXT NOT NULL DEFAULT 'Unknown',
        browser TEXT NOT NULL DEFAULT 'unknown',
        campaign TEXT NOT NULL DEFAULT 'none'
      )
    `).then(async () => {
      // Safe additive migration for installations with existing visitor_events.
      const columns = await client.execute("PRAGMA table_info(visitor_events)");
      const names = new Set(columns.rows.map((column) => column.name));
      for (const [name, defaultValue] of [
        ["country", "ZZ"], ["region", "Unknown"],
        ["browser", "unknown"], ["campaign", "none"],
      ]) {
        if (!names.has(name)) {
          try {
            await client.execute(`ALTER TABLE visitor_events ADD COLUMN ${name} TEXT NOT NULL DEFAULT '${defaultValue}'`);
          } catch (error) {
            // Concurrent serverless instances may have created the same column.
            if (!/duplicate column/i.test(String(error.message))) throw error;
          }
        }
      }
      return client.execute("CREATE INDEX IF NOT EXISTS visitor_events_recorded_at ON visitor_events(recorded_at)");
    }).catch((error) => {
      initialization = null;
      throw error;
    });
  }
  return initialization;
}

async function recordEvent(event) {
  await ensureAnalyticsTable();
  // Limit duplicate page refreshes per session within a short time window.
  // This is NOT a bot-proof or fraud-resistant counter.
  const result = await client.execute({
    sql: `INSERT INTO visitor_events (session_id, path, source, device, country, region, browser, campaign)
      SELECT ?, ?, ?, ?, ?, ?, ?, ?
      WHERE NOT EXISTS (
        SELECT 1 FROM visitor_events
        WHERE session_id = ? AND path = ?
          AND recorded_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 seconds')
      )
      AND (
        SELECT COUNT(*) FROM visitor_events
        WHERE recorded_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', 'start of day')
      ) < 2000`,
    args: [event.sessionId, event.path, event.source, event.device, event.country || "ZZ", event.region || "Unknown", event.browser || "unknown", event.campaign || "none", event.sessionId, event.path],
  });
  return result.rowsAffected > 0;
}

async function getAnalytics({ days = 30 } = {}) {
  await ensureAnalyticsTable();
  const period = days === 7 ? "-7 days" : "-30 days";
  const args = [period];
  // Dashboard queries aggregate only; never expose session identifiers.
  const [summary, byDay, pages, devices, sources, countries, regions, browsers, campaigns] = await Promise.all([
    client.execute({
      sql: `SELECT COUNT(*) AS pageViews, COUNT(DISTINCT session_id) AS sessions
        FROM visitor_events WHERE recorded_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?)`,
      args,
    }),
    client.execute({
      sql: `SELECT substr(recorded_at, 1, 10) AS day, COUNT(*) AS views
        FROM visitor_events WHERE recorded_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?)
        GROUP BY substr(recorded_at, 1, 10) ORDER BY day`,
      args,
    }),
    client.execute({
      sql: `SELECT path AS name, COUNT(*) AS views FROM visitor_events
        WHERE recorded_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?)
        GROUP BY path ORDER BY views DESC LIMIT 10`,
      args,
    }),
    client.execute({
      sql: `SELECT device AS name, COUNT(*) AS views FROM visitor_events
        WHERE recorded_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?)
        GROUP BY device ORDER BY views DESC`,
      args,
    }),
    client.execute({
      sql: `SELECT source AS name, COUNT(*) AS views FROM visitor_events
        WHERE recorded_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?)
        GROUP BY source ORDER BY views DESC LIMIT 10`,
      args,
    }),
    ...["country", "country || ' / ' || region", "browser", "campaign"].map((dimension) =>
      client.execute({
        sql: `SELECT ${dimension} AS name, COUNT(*) AS views FROM visitor_events
          WHERE recorded_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?)
          GROUP BY ${dimension} ORDER BY views DESC LIMIT 15`,
        args,
      })
    ),
  ]);
  const rows = (result) => result.rows.map((row) => ({
    ...row,
    views: Number(row.views),
  }));
  return {
    days,
    pageViews: Number(summary.rows[0]?.pageViews || 0),
    sessions: Number(summary.rows[0]?.sessions || 0),
    byDay: rows(byDay),
    pages: rows(pages),
    devices: rows(devices),
    sources: rows(sources),
    countries: rows(countries),
    regions: rows(regions),
    browsers: rows(browsers),
    campaigns: rows(campaigns),
  };
}

// Call through an administrator-controlled maintenance job if data volume grows.
async function pruneOldEvents() {
  await ensureAnalyticsTable();
  return client.execute("DELETE FROM visitor_events WHERE recorded_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days')");
}

module.exports = { validateEvent, recordEvent, getAnalytics, pruneOldEvents };
