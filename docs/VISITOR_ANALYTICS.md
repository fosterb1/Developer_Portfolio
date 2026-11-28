# Visitor analytics (draft feature)

This feature adds an **Analytics** tab to the existing authenticated Admin CMS. The public website records anonymous page-view events when a visitor opens the homepage or a numeric project detail route.

## What it measures

- Page views (deduplicated for the same session and page within 30 seconds)
- Estimated browser-tab sessions (not unique humans)
- Top pages, device classes, referring hostnames, and daily views for 7 or 30 days

Approximate country and region are derived on the server from Vercel's geolocation routing headers, not from IP addresses stored in the database. Missing locations show Unknown. Country/region fields are available only for new events after this release; old records remain Unknown.\n\nFor campaign attribution, link to your homepage with `?utm_source=linkedin&utm_campaign=portfolio_launch` or `?utm_source=facebook&utm_campaign=portfolio_launch`. Referrers may be lost in social apps, so these tags improve attribution. They are optional; the tracker keeps only a validated source and campaign label.\n\nIt **does not identify individual visitors**. It does not collect raw IP addresses, city, exact device fingerprints, names, emails, cookies, full referrer URLs or browser user-agent strings. Approximate country, state/province-level region codes, and browser family are stored as categories. Browser Do Not Track and Global Privacy Control opt-outs are respected. Blocking JavaScript or storage disables tracking.

## Feature gates and environment isolation

**Tracking is off by default**, even on a built preview. Both flags must be explicitly configured with the literal value `true` in the appropriate deployment environment:

- `ANALYTICS_ENABLED=true` enables backend capture and admin reporting.
- `VITE_ANALYTICS_ENABLED=true` enables the React page-view collector at build time.

The current Vercel project has `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` targeted to production, preview and development. This **does not establish separate databases**. Do not turn these flags on for previews until an independently created test database is attached using preview-specific settings; do not copy production credentials into it. To activate in production, verify privacy disclosure, capacity, and abuse controls first.

## Architecture

- React `VisitTracker` calls `POST /api/analytics/visit` on public route navigation.
- Express validates a strict payload and stores it in Turso/libSQL table `visitor_events`.
- The CMS calls authenticated `GET /api/admin/analytics?days=7|30`.
- The analytics table/index is created lazily; an additive migration adds country, region, browser and campaign columns to the analytics table only, preserving previous event rows.
- Events older than 30 days are removed **when the administrator loads the dashboard**, not by a scheduled retention process. If the dashboard is not opened, records can remain longer.
- A DB-side write cap allows at most approximately 2,000 events per UTC day; high-traffic sites need a stronger provider-level rate limit. Count aggregation, abuse requests and DB reads may still consume quota.

## Release checklist

1. Confirm the preview uses a **separate test Turso database**, not the production database; preview visits otherwise mix with production and may create the analytics table in production.
2. Run `npm ci --prefix client` and `npm run build --prefix client`.
3. Run `npm test` (runs payload validation and dependency-free fake-database backend integration tests). These tests do not reach Turso. Then run a separate real-database test with isolated preview credentials when available.
4. Test: homepage visit, numeric project page, refresh deduplication, opt-outs, failed analytics requests, admin login, and 401 response without a bearer token.
5. Test the Analytics tab with 7 and 30 days, empty state, and browser/mobile layouts.
6. Check Turso write/read quotas, set provider-level bot protection/rate limits, and add a public privacy notice appropriate for your visitors' jurisdictions.
7. Confirm that Vercel preview does not auto-deploy this branch against production resources.
8. Keep the PR in draft until verification and owner review are complete.

**Test coverage caveat:** The mocked database tests check parameter binding, reporting shape, table initialization, duplicate-suppression SQL, daily-cap SQL, and retention SQL. They do not validate actual SQL execution, Vercel runtime auth, or cross-request concurrency. These require separate tests before activation.\n\n**Accuracy caveat:** A public analytics ingestion endpoint cannot reliably distinguish bots from humans or prevent sophisticated spoofing. Session counts are approximate, not individuals. Do not use these figures for advertising billing or legal reporting.
