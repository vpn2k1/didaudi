# Cloudflare migration (Phase 1)
This branch adds a parallel Hono Worker backend and a D1 repository. The existing Express entrypoint remains for local development and regression tests. The deployed API uses D1, not filesystem writes. Existing Next.js pages and API shapes are retained. OpenNext is used as the compatibility-first adapter; vinext is beta and must pass a separate compatibility check before adoption.

## Prerequisites
Use Node 22+, a Cloudflare account and Wrangler login. Install dependencies with `npm run install:all` (the new dependencies require regenerating be/web package-lock.json before switching CI to npm ci). No production deployment is automatic.

## Local
1. `cd be && npm run db:local && npm run seed:local && npm run cf:dev`
2. In another terminal, `cd web && npm run dev`. The local API fallback is localhost:4000.
3. For admin, copy be/.dev.vars.example to be/.dev.vars and set a strong password and random secret. The Worker sets a Secure cookie; use localhost or HTTPS.
4. Run root `npm run check`, backend `npm run cf:dry-run`, web `npm run cf:build`. Test local Worker API with curl http://localhost:4000/api/health and /api/provinces.
5. Preview with both Workers through Wrangler multi-worker dev or deploy to separate staging Worker names and a separate D1 instance. Do not share staging DB with production.

## Cloudflare resources / production
- In be/: `npx wrangler d1 create didaudi-db`. Replace the all-zero placeholder database_id in be/wrangler.jsonc with the returned ID.
- `npm run db:remote`; then `npm run seed:remote -- --confirm`. Seed inserts missing IDs without overwriting edited records. Verify counts, source attribution and all 140 demo flags.
- `npx wrangler secret put ADMIN_PASSWORD` and `npx wrangler secret put ADMIN_SESSION_SECRET` (minimum 12 and 32 chars); keep Google disabled until quota is configured.
- `npm run cf:deploy` in be/. API workers.dev and preview URLs are disabled; it is reachable via service binding.
- In web/: set NEXT_PUBLIC_SITE_URL for actual domain at build time and keep NEXT_PUBLIC_ALLOW_INDEXING=false until independently verified content exists. `npm run cf:build && npm run cf:deploy`. Bind a custom domain in Cloudflare dashboard after smoke tests.
- The web Worker uses service binding API for server-rendered data and browser /api requests, preserving same-origin cookies. No API secrets are in public env.
- Before production: confirm plan limits, dependency lockfiles, access controls, deployment smoke test and backup/restore. Use D1 Time Travel and exports. Never seed over production without review.

## Scope and next phases
- SQL schema preserves string IDs, all JSON fields, photo attribution and source metadata; search first narrows by province/category and a conservative coordinate box, then reuses existing ranking. It is not PostGIS. Global search, planner, province cover and photos still have scans; benchmark and optimize using indexed queries/FTS5 before scaling.
- Rate limits use Workers native bindings (per-location approximate, not a global Google billing cap); keep paid Google disabled by default.
- R2, upload UI, Turnstile, Access, multi-account auth, FTS5, true routing, itinerary persistence, data verification, SEO and commercial launch are subsequent phases. Do not copy Google imagery into R2.
- Preserve demo flags, source/attribution and noindex. Never fabricate hours, prices or ratings.
