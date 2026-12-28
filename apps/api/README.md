# Tapiz REST API

Hono REST API with a standalone Node entrypoint and a Vercel-compatible serverless
entrypoint. The database is Aiven MySQL 8.4 (Drizzle, versioned migrations in
`drizzle/`) with Valkey for cache and write-behind buffers. Production runs on
Vercel; [ops/vps](ops/vps/README.md) holds the standalone VPS stack and
[ops/vps/ARCHITECTURE.md](ops/vps/ARCHITECTURE.md) the seasonal runtime model.

## Development

```bash
npm install
npm run dev:local   # against the ops/local-mysql Docker stack (see the root README)
```

The local server listens on `http://localhost:3001` (`PORT`). Health check:
`GET /api/health`. `dev:local` reads only `ops/local-mysql/api.env`; plain
`npm run dev` reads `apps/api/.env`. A database from scratch:
[SETUP-FROM-SCRATCH.md](SETUP-FROM-SCRATCH.md).

## Checks

```bash
npm run typecheck
npm run build
npm run lint
npm test
```

## Environment

Copy `.env.example` to `.env` and fill in values. Required variables:

| Variable | Purpose |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` (or `DATABASE_URL`) | MySQL connection |
| `DB_SSL` / `DB_SSL_CA` | Verified TLS (Aiven project CA) |
| `DB_POOL_MAX` | Shared process pool size. VPS baseline: `10`; Vercel compatibility: `1` |
| `VALKEY_URL` | Valkey/Redis connection |
| `JWT_SECRET` | Auth token signing |
| `CRON_SECRET` | Protects scheduled endpoints |
| `MAIL_SERVICE_URL` / `MAIL_SERVICE_SECRET` | Mail service |
| `FILE_STORAGE_ENABLED`, `STORAGE_S3_*` | File storage in an R2/S3 bucket (see `.env.example`) |

## VPS

The production-shaped Compose stack, capacity baseline and database/cache
migration order are documented in [ops/vps/README.md](ops/vps/README.md).
Valkey stays private; only Caddy exposes ports 80/443. The database is the managed Aiven MySQL over verified TLS.

## Vercel

Production runs as a Vercel Node.js function (project `tapiz-rest-api`) through
[api/index.ts](api/index.ts).

Required production env vars on Vercel:

| Variable | Purpose |
|---|---|
| `DB_*`, `DB_SSL=true`, `DB_SSL_CA` | MySQL connection |
| `VALKEY_URL` | Valkey/Redis connection |
| `JWT_SECRET` | JWT signing |
| `CRON_SECRET` | Scheduled endpoint protection |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated |
| `MAIL_SERVICE_URL` / `MAIL_SERVICE_SECRET` | Mail microservice |
| `FILE_STORAGE_ENABLED`, `STORAGE_S3_*` | File storage in an R2 bucket |
| `PDF_SERVICE_URL` | PDF microservice |
| `EXCEL_SERVICE_URL` | Excel microservice |

Notes:

- The Vercel bridge disables the default body parser and forwards request/response streams so file downloads work correctly in serverless mode.
- For production, set `MAIL_SERVICE_URL`, `PDF_SERVICE_URL`, and `EXCEL_SERVICE_URL` to deployed HTTPS service URLs, not localhost values.

## Scheduled Jobs

See [CRONS.md](CRONS.md) for the full list of scheduled endpoints, how they are triggered, and setup instructions.
