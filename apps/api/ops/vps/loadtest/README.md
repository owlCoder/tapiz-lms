# Burst-mode local load test

Simulates the target scenario from `../ARCHITECTURE.md`'s "Burst" capacity mode — 2 API
replicas, PgBouncer, one dedicated worker — against a **completely disposable local Docker
stack**: fresh Postgres/Valkey volumes (never the production `postgres_data`/`valkey_data`
volumes, never Aiven, never any dev/prod database). Safe to run alongside another local Caddy
or Aura Beats instance — this stack does not bind port 80/443 at all (the load-balanced Caddy
listener used by this harness runs on `:8090` instead — see step 3).

## Status: run on 2026-09-06 — the burst causes a real, brief total outage

This harness was actually executed end-to-end on a MacBook (Docker Desktop, 2 vCPU/4 GB assigned
to the daemon — see the container CPU limits in `../docker-compose.yml`, unrelated to the host's
own core count). Two real bugs were found and fixed as part of getting it to run at all — both
were latent since the VPS assets were first written, only surfaced by an actual build/run attempt:

1. **`context: ../../..` in `../docker-compose.yml` resolved one directory short of the repo
   root** (`apps/` instead of `tapiz-lms/`), so `docker compose build` failed outright with
   `apps/apps: no such file or directory` before this fix. `docker compose config` never caught
   it because it doesn't validate that a build context/dockerfile pair actually resolves to real
   files on disk.
2. **`edoburu/pgbouncer:1.24.1` does not exist on Docker Hub** — that image only ever published a
   floating `latest` tag. `../docker-compose.yml` now pins by digest instead
   (`edoburu/pgbouncer@sha256:4c1ca...`, currently PgBouncer 1.25.2) so this doesn't silently
   drift or break again the same way.

With both fixed, the full stack (`postgres`, `valkey`, `pgbouncer`, `api1`, `api2`, `worker`,
`scheduler`, `caddy`) built and reported healthy. Schema push and a 500-student seed both
succeeded against the disposable Postgres. Two burst runs were executed:

- **Run 1 — k6 pointed directly at `api1`'s mapped port (58081), bypassing Caddy entirely.**
  All 500 logins and 50 scans eventually succeeded (0 failures), but login latency was severe:
  **median ~30.0s, p95 ~30.1s** (essentially every login serialized against the same single
  Node process). `docker stats` during this run showed `api1` pegged at ~100-110% CPU for the
  full 30s while `api2` sat at ~0% — because nothing was routing any traffic to `api2` at all in
  this configuration.
- **Run 2 — k6 pointed at Caddy's actual `round_robin` endpoint (`:8090`, added to
  `docker-compose.loadtest.yml` for this reason).** Both replicas shared the CPU load this time
  (`api1`/`api2` both ~100-130%), and login latency roughly halved (**median ~16.6s, p95
  ~16.7s**) — confirming that spreading bcryptjs's CPU cost across replicas does help, but 16.6s
  is still not an acceptable login-burst experience.
  **40 of 50 QR scans failed with HTTP 503** in this run (`scan: not 5xx` check: 10 passes, 40
  fails). Caddy's own logs explain exactly why: its active health checker
  (`health_uri /api/health/live`, `health_timeout 5s`) got no response from *either* replica for
  about 5 seconds during the login burst (`"HTTP request failed"` for both `api1:3001` and
  `api2:3001` at the same timestamp) — the Node event loop was so busy with synchronous bcrypt
  compares that it couldn't service even the trivial liveness probe in time. Caddy correctly
  removed both unhealthy upstreams from the pool, so for that ~5-second window *every* request,
  including unrelated QR scans, got `503 no upstreams available` — not degraded latency, a total
  (if brief) outage. Both replicas recovered together once the login burst finished.

**This means the target scenario (~500 parallel logins + 50 parallel QR scans) does NOT pass as
architected today.** The bottleneck is exactly what `../ARCHITECTURE.md` predicted in principle
(`bcryptjs` is CPU-bound and a large login burst saturates a Node process), but the actual failure
mode is worse than "QR scans get slower": it is a **shared-fate outage**, because the health
checker itself starves alongside real traffic and evicts every replica at once. Two replicas
reduce the blast radius (halved latency) but do not prevent it, because bcrypt work on each
replica is still enough to starve that replica's own event loop, including its own health
endpoint. Candidate next steps for the user to decide on (not implemented here): more replicas
(reduces per-replica share further but doesn't remove the shared-fate mechanism), a longer
`health_timeout`/looser health check tuned specifically to survive a login burst (trades outage
risk for slower detection of an actually-dead replica), or revisiting `bcryptjs` for a
thread-pool-based bcrypt implementation compatible with the existing `$2a$`/`$2b$` hash format
(requires a hash-compatibility test first, not a silent swap).

Everything below (PgBouncer pool/waiter stats, Valkey restart persistence, scheduler retry
behavior) was exercised structurally during this same session (stack came up healthy, schema
pushed, scheduler container ran and stayed healthy) but not re-captured with fresh numbers in
this file — re-run steps 4-6 if those specific numbers are needed for a future report.

## 1. Start the disposable stack

Run compose from `apps/api/ops/vps/` (not from this `loadtest/` directory) — `../docker-compose.yml`'s
build `context`/volume paths and its `env_file: ${TAPIZ_ENV_FILE:-.env}` default all resolve
relative to that file's own directory, and the overlay's relative paths (`./loadtest/...`) are
written to match:

```bash
cd apps/api/ops/vps
cp env.example .env
# Fill POSTGRES_PASSWORD, JWT_SECRET, JWT_REFRESH_SECRET, CRON_SECRET with disposable
# local-only values — never copy real dev/production secrets into this file.

docker compose --env-file .env \
  -f docker-compose.yml -f loadtest/docker-compose.loadtest.yml \
  up -d --build postgres valkey pgbouncer api1 api2 worker scheduler caddy

# Wait for every service to report healthy:
docker compose --env-file .env -f docker-compose.yml -f loadtest/docker-compose.loadtest.yml ps
```

Host ports (override via `.env` if any collide with something else already running):
`LOADTEST_POSTGRES_PORT` (default 55432), `LOADTEST_PGBOUNCER_PORT` (56432),
`LOADTEST_API1_PORT` (58081), `LOADTEST_API2_PORT` (58082), `LOADTEST_WORKER_PORT` (58083),
`LOADTEST_CADDY_PORT` (8090 — plain HTTP, load-balanced across api1/api2, never 80/443).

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

Point k6 at Caddy's load-balanced `:8090` endpoint, not at one replica's mapped port directly —
hitting a single replica (e.g. `:58081`) only exercises that one process and understates how much
the burst actually degrades the service, since it never triggers Caddy's health-check eviction
behavior described in the Status section above:

```bash
cd apps/api/ops/vps/loadtest
docker run --rm -i \
  -e LOADTEST_API_BASE_URL=http://host.docker.internal:8090 \
  -e LOADTEST_STUDENT_COUNT=500 \
  -e LOADTEST_QR_SCAN_COUNT=50 \
  -e LOADTEST_SESSION_ID=<id from step 2> \
  -e LOADTEST_DEMO_PASSWORD=DemoLozinka123! \
  grafana/k6 run - --summary-export=/dev/stdout < k6-burst.js > k6-summary.json
```

(`http.docker.internal` works from Docker Desktop on macOS/Windows. On a Linux Docker host, add
`--network=host` to the `docker run` and use `http://localhost:8090` instead.)

k6's summary reports `http_req_duration` p50/p95/p99 directly, plus this script's own
`login_success`/`login_failure`/`scan_success`/`scan_failure` counters and
`login_duration_ms`/`scan_duration_ms` trends. Copy the actual printed numbers into whatever
report references this run — do not paraphrase them as "passed"/"failed" without the numbers
attached. To reproduce Run 1's api1-only comparison instead, use
`LOADTEST_API_BASE_URL=http://host.docker.internal:58081`.

## 4. Observe infrastructure state during/after the burst

Run these **while the k6 run from step 3 is in flight** (open a second terminal, `cd` back to
`apps/api/ops/vps`) to capture the actual state under load, not just after it settles:

```bash
# Container CPU/RAM
docker stats --no-stream

# PgBouncer pool/waiter state
docker compose --env-file .env -f docker-compose.yml -f loadtest/docker-compose.loadtest.yml \
  exec pgbouncer psql -h 127.0.0.1 -p 5432 -U tapiz -d pgbouncer -c "SHOW POOLS;" -c "SHOW STATS;"

# PostgreSQL active connections
docker compose --env-file .env -f docker-compose.yml -f loadtest/docker-compose.loadtest.yml \
  exec postgres psql -U tapiz -d tapiz -c "SELECT count(*), state FROM pg_stat_activity GROUP BY state;"

# Valkey memory/stats
docker compose --env-file .env -f docker-compose.yml -f loadtest/docker-compose.loadtest.yml \
  exec valkey valkey-cli INFO memory
```

## 5. Verify Valkey AOF/RDB survives a restart

```bash
docker compose --env-file .env -f docker-compose.yml -f loadtest/docker-compose.loadtest.yml \
  restart valkey
docker compose --env-file .env -f docker-compose.yml -f loadtest/docker-compose.loadtest.yml \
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
docker compose --env-file .env -f docker-compose.yml -f loadtest/docker-compose.loadtest.yml \
  exec scheduler cat /var/lib/tapiz-scheduler/last-run.json

docker compose --env-file .env -f docker-compose.yml -f loadtest/docker-compose.loadtest.yml \
  logs scheduler --tail 50
```

## 7. Teardown (removes the disposable volumes)

```bash
docker compose --env-file .env -f docker-compose.yml -f loadtest/docker-compose.loadtest.yml down -v
```

## What this harness does NOT prove

- Real network latency, multi-host Caddy behavior on an actual VPS's network/disk, or how the
  measured numbers above would change with the VPS's actual CPU allocation — this run used
  Docker Desktop on a MacBook, not a real VPS.
- Off-host encrypted backup/restore (no backup automation exists yet — see ARCHITECTURE.md).
- Real GitHub Actions cadence retirement — the scheduler here has not run unattended through a
  real weekly/monthly cycle.
- Anything about DNS/TLS cutover, which never happens in this harness.

## What this harness DID prove (2026-09-06 run)

- The burst-mode Compose stack actually builds and starts healthy end-to-end, including
  PgBouncer and the scheduler — this was previously unverified only because of a sandbox Docker
  Hub restriction, not a code problem (see git history for that earlier state).
- Two real bugs in `../docker-compose.yml`, both now fixed (see Status above): a build-context
  path that was one directory short, and a PgBouncer image tag that never existed.
- The 500-login + 50-QR-scan target scenario does not pass as architected: it causes a real,
  reproducible ~5-second total outage (`503 no upstreams available` from Caddy, both replicas
  simultaneously) for any traffic in flight during the login burst, because bcryptjs CPU work
  starves the health-check endpoint alongside real requests. This is a stronger claim than
  "QR scan latency degrades" — re-verify it is still true after any mitigation is attempted.
