# Tapiz REST API

Hono REST API with a standalone Node entrypoint and a Vercel-compatible serverless
entrypoint. Both are permanent, seasonal production runtimes — see
[ops/vps](ops/vps/README.md) for the VPS stack (authoritative during the active
semester: traffic-isolated API lanes, private PostgreSQL, PgBouncer) and
[ops/vps/ARCHITECTURE.md](ops/vps/ARCHITECTURE.md)'s "Seasonal dual-runtime model"
for how it and the Vercel+Aiven runtime (authoritative during the low-traffic
period) hand off to each other. Neither is a migration target for the other.

## Development

```bash
npm install
npm run dev
```

The local server listens on `http://localhost:3001` by default (`PORT` in
`.env`). Health check: `GET /api/health`. The dev process loads
`apps/api/.env`; it needs a PostgreSQL connection and Valkey/Redis variables.

## Checks

```bash
npm run typecheck
npm run build
npm run lint
```

## Environment

Copy `.env.example` to `.env` and fill in values. Required variables:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` / `DB_*` | PostgreSQL connection |
| `DB_POOL_MAX` | Shared process pool size. VPS baseline: `10`; Vercel compatibility: `1` |
| `VALKEY_URL` | Valkey/Redis connection |
| `JWT_SECRET` | Auth token signing |
| `CRON_SECRET` | Protects scheduled endpoints |
| `MAIL_SERVICE_URL` / `MAIL_SERVICE_SECRET` | Mail service |
| `STORAGE_SERVICE_URL` / `STORAGE_SERVICE_SECRET` | Storage service |

## VPS

The production-shaped Compose stack, capacity baseline and database/cache
migration order are documented in [ops/vps/README.md](ops/vps/README.md).
Keep PostgreSQL and Valkey private; only Caddy exposes ports 80/443.

## Vercel compatibility

Until DNS cutover is complete, the existing production deployment can still run
as a Vercel Node.js serverless function through [api/index.ts](api/index.ts).

Required production env vars on Vercel:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection |
| `VALKEY_URL` | Valkey/Redis connection |
| `JWT_SECRET` | JWT signing |
| `CRON_SECRET` | Scheduled endpoint protection |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated |
| `MAIL_SERVICE_URL` / `MAIL_SERVICE_SECRET` | Mail microservice |
| `STORAGE_SERVICE_URL` / `STORAGE_SERVICE_SECRET` | Storage microservice |
| `PDF_SERVICE_URL` | PDF microservice |
| `EXCEL_SERVICE_URL` | Excel microservice |

Notes:

- The Vercel bridge disables the default body parser and forwards request/response streams so file downloads work correctly in serverless mode.
- For production, set `STORAGE_SERVICE_URL`, `MAIL_SERVICE_URL`, `PDF_SERVICE_URL`, and `EXCEL_SERVICE_URL` to deployed HTTPS service URLs, not localhost values.

## Scheduled Jobs

See [CRONS.md](CRONS.md) for the full list of scheduled endpoints, how they are triggered, and setup instructions.
