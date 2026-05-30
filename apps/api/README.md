# Tapiz REST API

Hono REST API running on Vercel Serverless. PostgreSQL via Aiven, Valkey (Redis) via Aiven.

## Development

```bash
npm install
npm run dev
```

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
| `VALKEY_URL` | Valkey/Redis connection |
| `JWT_SECRET` | Auth token signing |
| `CRON_SECRET` | Protects scheduled endpoints |
| `MAIL_SERVICE_URL` / `MAIL_SERVICE_SECRET` | Mail service |
| `STORAGE_SERVICE_URL` / `STORAGE_SERVICE_SECRET` | Storage service |

## Scheduled Jobs

See [CRONS.md](CRONS.md) for the full list of scheduled endpoints, how they are triggered, and setup instructions.
