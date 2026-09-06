# Burst-mode local load test

Simulates the target scenario from `../ARCHITECTURE.md`'s "Burst" capacity mode — 2 API
replicas, PgBouncer, one dedicated worker — against a **completely disposable local Docker
stack**: fresh Postgres/Valkey volumes (never the production `postgres_data`/`valkey_data`
volumes, never Aiven, never any dev/prod database). Safe to run alongside another local Caddy
or Aura Beats instance — this stack does not bind port 80/443 at all.

**Status: this harness has NOT been run end-to-end yet.** It was authored and every file in it
was reviewed, but the sandbox this was written in could not pull `node:24.19.0-alpine3.23` (used
by the scheduler image) or `edoburu/pgbouncer` from Docker Hub — the pull hung indefinitely even
for a trivial `hello-world` test image, which points at a registry/proxy restriction in that
sandbox rather than a normal slow connection (`postgres:18.4`, `valkey/valkey:8.1.10-alpine` and
`caddy:2.10-alpine` were already cached locally from earlier work and did not need a fresh pull).
Do not treat any number in this file as measured until someone actually runs steps 1-7 below on a
machine with working Docker Hub access and replaces this paragraph with the real output.

**Read this before trusting any number below**: this harness measures what actually happens. It
does not assume `bcryptjs` blocks the event loop and does not claim the 500-login + 50-scan
scenario "passed" unless the recorded p95/p99 and success counts actually support that. If a run
shows QR scan latency degrading during the login burst, or logins timing out, that is the real
result — report it as a proven bottleneck, not a caveat to explain away.

## 1. Start the disposable stack

```bash
cd apps/api/ops/vps/loadtest
cp ../env.example .env
# Fill POSTGRES_PASSWORD, JWT_SECRET, JWT_REFRESH_SECRET, CRON_SECRET with disposable
# local-only values — never copy real dev/production secrets into this file.

docker compose --env-file .env \
  -f ../docker-compose.yml -f docker-compose.loadtest.yml \
  up -d --build postgres valkey pgbouncer api1 api2 worker scheduler

# Wait for every service to report healthy:
docker compose --env-file .env -f ../docker-compose.yml -f docker-compose.loadtest.yml ps
```

Host ports (override via `.env` if any collide with something else already running):
`LOADTEST_POSTGRES_PORT` (default 55432), `LOADTEST_PGBOUNCER_PORT` (56432),
`LOADTEST_API1_PORT` (58081), `LOADTEST_API2_PORT` (58082), `LOADTEST_WORKER_PORT` (58083).

## 2. Push schema and seed fixture data

Run from `apps/api` (one level up from this file), against the disposable Postgres on its
mapped host port — **not** through the containers, and **not** with `NODE_ENV=production`
(the schema push guard and the seed script's own `checkSeedTarget` guard both refuse a
production-looking target on purpose):

```bash
cd apps/api
DB_HOST=localhost DB_PORT=55432 DB_USER=tapiz DB_PASSWORD=<same as .env> DB_NAME=tapiz \
  npm run db:push

DB_HOST=localhost DB_PORT=55432 DB_USER=tapiz DB_PASSWORD=<same as .env> DB_NAME=tapiz \
  SEED_STUDENT_COUNT=500 npm run seed:demo
```

`SEED_STUDENT_COUNT` defaults to 24 everywhere else (dev, E2E) — only this load test overrides
it, to 500, matching the target burst scenario. The seeded live session's fixed QR token is
`demo-p1-live`; resolve its numeric id for k6:

```bash
cd apps/api/ops/vps/loadtest
DATABASE_URL="postgres://tapiz:<password>@localhost:55432/tapiz" \
  node resolve-session-id.mjs
# prints the session id — pass it as LOADTEST_SESSION_ID below
```

## 3. Run the burst: 500 logins + 50 QR scans, overlapping

```bash
docker run --rm -i --network=host \
  -e LOADTEST_API_BASE_URL=http://localhost:58081 \
  -e LOADTEST_STUDENT_COUNT=500 \
  -e LOADTEST_QR_SCAN_COUNT=50 \
  -e LOADTEST_SESSION_ID=<id from step 2> \
  -e LOADTEST_DEMO_PASSWORD=DemoLozinka123! \
  grafana/k6 run - < k6-burst.js \
  --summary-export=/dev/stdout > k6-summary.json
```

(`--network=host` only works on Linux Docker hosts; on macOS/Windows Docker Desktop, drop
`--network=host` and use `http://host.docker.internal:58081` for `LOADTEST_API_BASE_URL` instead.)

k6's summary reports `http_req_duration` p50/p95/p99 directly, plus this script's own
`login_success`/`login_failure`/`scan_success`/`scan_failure` counters and
`login_duration_ms`/`scan_duration_ms` trends. Copy the actual printed numbers into whatever
report references this run — do not paraphrase them as "passed"/"failed" without the numbers
attached.

## 4. Observe infrastructure state during/after the burst

Run these **while the k6 run from step 3 is in flight** (open a second terminal) to capture the
actual state under load, not just after it settles:

```bash
# Container CPU/RAM
docker stats --no-stream

# PgBouncer pool/waiter state
docker compose --env-file .env -f ../docker-compose.yml -f docker-compose.loadtest.yml \
  exec pgbouncer psql -h 127.0.0.1 -p 5432 -U tapiz -d pgbouncer -c "SHOW POOLS;" -c "SHOW STATS;"

# PostgreSQL active connections
docker compose --env-file .env -f ../docker-compose.yml -f docker-compose.loadtest.yml \
  exec postgres psql -U tapiz -d tapiz -c "SELECT count(*), state FROM pg_stat_activity GROUP BY state;"

# Valkey memory/stats
docker compose --env-file .env -f ../docker-compose.yml -f docker-compose.loadtest.yml \
  exec valkey valkey-cli INFO memory
```

## 5. Verify Valkey AOF/RDB survives a restart

```bash
docker compose --env-file .env -f ../docker-compose.yml -f docker-compose.loadtest.yml \
  restart valkey
docker compose --env-file .env -f ../docker-compose.yml -f docker-compose.loadtest.yml \
  exec valkey valkey-cli DBSIZE
# Compare against DBSIZE noted before the restart — it must match (AOF replay on startup).
```

## 6. Verify scheduler retry/failure behavior

The scheduler only fires jobs whose cron expression matches the current UTC minute (see
`../scheduler/scheduler.mjs`), so waiting for a real cadence match is impractical for a manual
test. Instead, trigger one job's route directly and inspect the scheduler's persisted state and
logs:

```bash
# Force a failure by temporarily using the wrong CRON_SECRET for one manual call, then compare
# against a correct call, and inspect state:
docker compose --env-file .env -f ../docker-compose.yml -f docker-compose.loadtest.yml \
  exec scheduler cat /var/lib/tapiz-scheduler/last-run.json

docker compose --env-file .env -f ../docker-compose.yml -f docker-compose.loadtest.yml \
  logs scheduler --tail 50
```

## 7. Teardown (removes the disposable volumes)

```bash
docker compose --env-file .env -f ../docker-compose.yml -f docker-compose.loadtest.yml down -v
```

## What this harness does NOT prove

- Real network latency, multi-host Caddy behavior, or anything specific to an actual VPS's
  network/disk — this is one machine's Docker daemon.
- Off-host encrypted backup/restore (no backup automation exists yet — see ARCHITECTURE.md).
- Real GitHub Actions cadence retirement — the scheduler here has not run unattended through a
  real weekly/monthly cycle.
- Anything about DNS/TLS cutover, which never happens in this harness.
