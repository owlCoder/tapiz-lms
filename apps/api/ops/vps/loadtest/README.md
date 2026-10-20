# Burst-mode local load test

Simulates the target scenario from `../ARCHITECTURE.md`'s "Burst" capacity mode — 2 API
replicas, PgBouncer, one dedicated worker — against a **completely disposable local Docker
stack**: fresh Postgres/Valkey volumes only. This never connects to the AD Sistem production
PostgreSQL, never the Aiven-hosted dev PostgreSQL, and never the named production
`postgres_data`/`valkey_data` volumes. Safe to run alongside another local Caddy or Aura Beats
instance — this stack never binds port 80/443 (the load-balanced Caddy listener used by this
harness runs on `:8090` instead — see step 3).

## Status: run on 2026-09-06 — shared-lane outage found, then fixed by traffic isolation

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

**This meant the target scenario (~500 parallel logins + 50 parallel QR scans) did NOT pass as
architected in Runs 1-2.** The bottleneck was exactly what `../ARCHITECTURE.md` predicted in
principle (`bcryptjs` is CPU-bound and a large login burst saturates a Node process), but the
actual failure mode was worse than "QR scans get slower": it was a **shared-fate outage**,
because the health checker itself starved alongside real traffic and evicted every replica at
once. More replicas on a single shared lane would only have reduced the blast radius, not removed
the shared-fate mechanism — the login lane and the scan lane were the same containers.

### Run 3 — traffic isolation by path (the fix)

Rather than add more replicas to the same shared lane or loosen the health-check timeout (both of
which only reduce the symptom without protecting the scan lane specifically), the architecture was
changed to isolate traffic onto separate containers, all running the same image:

- `auth-api-1` / `auth-api-2` — serve **only** `POST /api/auth/login`.
- `scan-api` — serves **only** `POST /api/attendance/scan` and `/api/attendance/scan-student`.
- `general-api` — everything else, plus the scheduler's private `:8080` cron calls.
- `worker` stays exactly one instance, unchanged.
- PgBouncer and Valkey stay shared across all lanes, unchanged — this was never where the
  bottleneck was.

Caddy routes by exact path match (see `../Caddyfile`) — narrowest routes first, catch-all last.
The same 500-login + 50-QR-scan k6 burst was re-run against this topology, through Caddy's
`:8090` load-test listener exactly as in Run 2, with a fresh disposable seed:

- **Login latency was essentially unchanged** (median ~16.6s, p95 ~16.7s) — expected, since
  `auth-api-1`/`auth-api-2` still do the same total bcryptjs CPU work as before. Isolating traffic
  does not make bcrypt faster.
- **All 550 checks passed, 0 failures** (`login: 200`: 500/500, `scan: not 5xx`: 50/50) — no 503s
  anywhere, and Caddy's logs recorded zero health-checker eviction events during the entire run
  (compare to Run 2's `"HTTP request failed"` pair and `"no upstreams available"` 503s).
- **QR scan latency**: median ~2.7ms, p95 ~5.4ms — not just "not degraded", actually faster than
  the very first single-container smoke test, because `scan-api` was never touched by the login
  burst's CPU cost at all. `docker stats` during the run confirmed this directly: `auth-api-1`/
  `auth-api-2` pegged at ~100-108% CPU for the login burst's duration while `scan-api` and
  `general-api` stayed at 0-11% throughout.

**Traffic isolation fixes the shared-fate outage.** It does not make logins fast — that remains a
`bcryptjs` CPU cost, unresolved, and out of scope to fix here without a separate hash-compatibility
test (see `../CLAUDE.md`'s "no bcrypt implementation change without a hash-format compatibility
test" rule). What it does is guarantee that however slow or saturated the login lane gets, it can
never take unrelated QR scan traffic down with it, because they no longer share a process, an
event loop, or a health check.

**This first pass covers exactly two traffic classes (login, QR scan) because those are the two
the original 500+50 scenario named and this harness actually measured.** The same shared-process
risk applies to any other CPU-heavy or long-running route on `general-api` today — bulk student
import, PDF/Excel report generation, bulk edits/exports, password reset (also bcrypt), or a
poorly-bounded DB query or large JSON payload. `general-api` is not yet
isolated internally by risk class, and none of those routes have been profiled or load-tested. A
follow-up audit should classify every endpoint by CPU/DB cost and request duration, then load-test
the riskiest categories the same way this file did for login/scan, before deciding whether
`general-api` itself needs to split into an interactive lane and a separate heavy-compute/admin
lane (with those long-running operations eventually moved to a job/worker model with a status
endpoint instead of holding an HTTP request and event loop for their full duration). Not
implemented here — this file only proves the login/scan split works for the two routes actually
tested.

Everything below (PgBouncer pool/waiter stats, Valkey restart persistence, and — at the time,
before the local scheduler was removed as redundant with GitHub Actions, see `../ARCHITECTURE.md`
— scheduler retry behavior) was exercised structurally during this session (stack came up
healthy, schema pushed) but not re-captured with fresh numbers in this file — re-run steps 4-5
if those specific numbers are needed for a future report.

## Update: bcryptjs → native bcrypt migration re-test (2026-09-06, same day, later pass)

`bcryptjs` was replaced with native `bcrypt` (event-loop-blocking pure-JS implementation → a
libuv-threadpool-backed C++/N-API addon), motivated directly by Run 2/3's finding above. The
same 500-login + 50-scan burst was re-run against the isolated-lane topology from Run 3, with a
fresh disposable seed. Full writeup with all numbers: `../GENERAL-API-AUDIT.md`'s "Third pass —
bcryptjs → native bcrypt migration, re-measured" section. Summary:

- **The Run 2 shared-fate outage (health-checker eviction, total 503s) did not recur.** Zero
  Caddy health-check failures, zero `no upstreams available` 503s, across every run in this
  pass — native bcrypt keeps the event loop responsive under CPU load, confirming the fix
  actually works, not just in theory.
- **A real, separate bug was found and fixed**: `docker-compose.yml`'s `pgbouncer` service had
  `DEFAULT_POOL_SIZE`/`RESERVE_POOL_SIZE` hardcoded to `12`/`3` with no env-var override path,
  despite `env.example` documenting them as tunable. Reproduced directly: 50 concurrent logins
  passed, 150 dropped to 96% with median latency 24.2s, 300+ was 100% failure — all failures
  were the app's own 8s `connectionTimeoutMillis` expiring while queued for a PgBouncer slot,
  with Postgres itself idle. Fixed to real env vars (`PGBOUNCER_DEFAULT_POOL_SIZE`/
  `PGBOUNCER_RESERVE_POOL_SIZE`, defaulting to 40/10 = 50 real connections).
- **Even with that fixed, 500 simultaneous fresh logins in a 30s window still fails** — not
  from a bug, but a real CPU ceiling: `docker stats` showed `auth-api-1`/`auth-api-2` pinned at
  ~194-200% CPU (their full 2-vCPU limit) for the whole run, while `pgbouncer`/`postgres` sat
  near-idle. 100 logins + 50 scans passed at 90%/94% respectively (login median 21.35s — slow
  but expected bcrypt-CPU cost; scan median 11.78ms once a scan VU got past its own login step
  — fast, confirming the scan lane itself stayes healthy).
- **The scan metric reading as "100% failed" at N=500 is a test-harness artifact, not an
  infra bug**: `k6-burst.js`'s `scanScenario` itself calls `/api/auth/login` to mint a token
  before every scan attempt, and that call is routed to the same saturated auth lane — so scan
  VUs were queued behind the 500 pure-login VUs for their own login step. `scan-api` logged
  zero requests during that run because the scan scenario never got past its login call within
  the 30s window, not because scan-api was unreachable or slow.
- **Real next step, not implemented here**: more auth-api replicas (each is stateless behind
  PgBouncer, scales linearly with real VPS cores) or confirming the actual arrival pattern for
  a login burst is less concentrated than "500 in 30 seconds" before assuming more replicas are
  required. Do not lower the bcrypt cost factor as a shortcut — that trades real security
  margin for throughput.

## Status: constrained-profile sizing run (2026-09-07)

**LOCAL DOCKER DESKTOP CONSTRAINED SIMULATION ONLY — not the real OVH host; absolute latency
and capacity numbers below are directional, not validated production sizing.
REAL OVH VALIDATION: NOT RUN / MANUAL ACTIVATION STEP** — see `../ARCHITECTURE.md`'s
Status section.

Ran this harness a second time, now under `../docker-compose.constrained-override.yml`
(a real 2 vCPU / 4 GB envelope — the base `docker-compose.yml`'s per-service limits sum to
~10.25 vCPU / ~9.6 GB, far larger than the target small-VPS profile this task is sizing for),
using the parameterized `K6_BURST_SIZES` support added to `k6-burst.js`.

**Iteration 1** (proportional split of the 2 vCPU budget across all 8 services, weighted
toward postgres/login lanes but still giving scan-api/general-api/worker real allocations):
a 50-login burst **failed completely — 100% of logins timed out at k6's 30s ceiling**.
`docker stats` showed both auth-api lanes pinned at a sustained ~40% CPU (exactly their 0.4
vCPU cap) for the full 30 seconds. PgBouncer's `SHOW POOLS` (see below — this run is also what
fixed that admin-console gap) showed `cl_waiting=0` throughout: the connection pool was never
the bottleneck, this was pure CPU starvation on bcryptjs.

**Fixed a real, separate bug found in the process**: `SHOW POOLS`/`SHOW STATS` were
unreachable (`FATAL: not allowed`) because the auto-generated `pgbouncer.ini` hardcodes
`admin_users = postgres` while `userlist.txt` only ever has a credential for the real `DB_USER`
(`tapiz`). Fixed by setting `ADMIN_USERS: ${POSTGRES_USER:?set POSTGRES_USER}` in
`../docker-compose.yml`; re-verified `SHOW POOLS` now returns real pool rows.

**Iteration 2** (reallocated the same 2 vCPU budget away from the near-idle services observed
in iteration 1 — postgres stayed under 1% CPU, scan-api/general-api/worker saw negligible load
— toward the two login lanes: `auth-api-1`/`auth-api-2` raised from 0.4 to 0.7 vCPU each):
a 50-login burst **passed — 50/50 logins succeeded, 5/5 QR scans succeeded**. A 100-login burst
run in the same k6 invocation (sequential, not overlapping — see `k6-burst.js`'s scenario
scheduling) **still failed completely — 0/100 succeeded, all timed out at 30s**, confirming a
real capacity ceiling somewhere between 50 and 100 concurrent logins at this 2 vCPU / 4 GB
envelope with only 0.7 vCPU per login lane.

**Conclusion carried into `../docker-compose.constrained-override.yml`**: iteration 2's
allocation (`postgres` 0.3, `pgbouncer` 0.05, `auth-api-1`/`auth-api-2` 0.7 each, `scan-api`
0.1, `general-api` 0.1, `worker` 0.03, `caddy` 0.02) is committed as the current starting
profile for a 2 vCPU / 4 GB target VPS, but it is only proven to handle a ~50-concurrent-login
burst, not 100 — either more real CPU is needed on the target VPS beyond 2 vCPU, or the actual
arrival pattern must be confirmed to be less concentrated than "100 in a few seconds" before
trusting this size VPS for the full target scenario. This local ceiling does not by itself
prove what the real OVH host can do (Docker Desktop CPU throttling behavior and a real host's
scheduler are not identical) — re-run this exact `K6_BURST_SIZES=50,100,200,500` sweep against
the real OVH VPS before relying on any of these numbers operationally.

## Serverless scan-burst run against the dev preview (2026-10-15)

`k6-scan-burst.js` measures the scan path alone: N demo students sign in during `setup()` (not
measured), then all scan the same live session at once. Unlike the rest of this document it ran
against the **Vercel dev preview** (separate Aiven dev Postgres, 20 connections, and dev Valkey),
never production:

```bash
docker run --rm -i -v "$PWD:/s" grafana/k6 run /s/k6-scan-burst.js \
  -e LOADTEST_API_BASE_URL=https://tapiz-rest-api-git-dev-danijel-jovanovis-projects.vercel.app \
  -e LOADTEST_SCAN_COUNT=100 -e LOADTEST_SUBJECT_CODE=DEMO-BP -e LOADTEST_QR_TOKEN=demo-bp-live
```

Needs `SEED_STUDENT_COUNT=100 npx tsx apps/api/scripts/modernization/seedLocalApp.ts --reset` against the dev database first. Each demo
subject has its own live session (`demo-p1-live`, `demo-bp-live`); a repeat run on the same
session returns 409 duplicates, which still exercises the full hot path.

| Code | Burst | Result | Postgres afterwards |
|---|---|---|---|
| Before fixes (`3384e5c78`, prod-like) | 50, then 100 | 0 errors | held idle by frozen instances for ~10 min |
| Before fixes | 100, ~9 min later | **30% HTTP 500** (~6s) | full: "remaining connection slots are reserved" |
| After fixes (`7418d07df`) | 100 first-time scans | 100/100 recorded, p50 1.1s, p95 3.9s (cold instances) | 0 connections held |
| After fixes | 100 again after 90s idle | 100/100 duplicates detected, p95 1.3s | 0 connections held |

The failures before the fixes were a chain: thawed instances still held Valkey sockets that Aiven
had closed (`valkey_timeout` 300s), so Valkey calls failed and every request fell back to
Postgres (session-revocation check plus the attendance DB path). Meanwhile frozen instances
kept their idle Postgres connections, so the 20 slots were already gone. Fixes: Valkey-only auth
revocation check, Valkey client replaced after 60s idle and queued during (re)connects,
idle Postgres connections closed before every Vercel response
(`releaseIdleDbConnections`). See `../VALKEY-CONFIG.md` for the Valkey side.

## 1. Start the disposable stack

Run compose from `apps/api/ops/vps/` (not from this `loadtest/` directory) — `../docker-compose.yml`'s
build `context`/volume paths and its `env_file: ${TAPIZ_ENV_FILE:-.env}` default all resolve
relative to that file's own directory, and the overlay's relative paths (`./loadtest/...`) are
written to match:

```bash
cd apps/api/ops/vps
cp env.example .env.loadtest
# Fill POSTGRES_PASSWORD, JWT_SECRET, JWT_REFRESH_SECRET, CRON_SECRET with disposable
# local-only values — never copy real dev/production secrets into this file, and never reuse
# an .env you already use against a real environment.
# Set VALKEY_URL=redis://valkey:6379 — this overlay's own disposable Valkey container
# (../docker-compose.yml no longer runs Valkey in production; see ARCHITECTURE.md). Never
# point this at a real Aiven rediss:// URL.
# RUNTIME_KIND=vps / ACTIVE_WRITE_RUNTIME=vps must both be set and matching, or every mutating
# route (including /api/auth/login) 503s with RUNTIME_STANDBY — see
# ../../../src/presentation/middleware/runtimeOwnershipGate.ts. env.example already sets both.

# IMPORTANT: docker-compose.yml reads each container's actual env from
# TAPIZ_ENV_FILE (default plain ".env"), NOT from whatever --env-file you pass to `docker
# compose` (that only affects variable substitution inside the compose YAML itself, e.g.
# ${POSTGRES_USER}). Both must point at the same file or the containers silently boot with an
# empty/wrong env (this bit an earlier run of this harness: RUNTIME_KIND/ACTIVE_WRITE_RUNTIME
# never reached the containers and every login 503'd until TAPIZ_ENV_FILE was set to match).
export TAPIZ_ENV_FILE=.env.loadtest

# Add ../docker-compose.constrained-override.yml to every command below to reproduce the
# 2 vCPU / 4 GB sizing runs from the Status section above; omit it to test against the full,
# unconstrained per-service limits in docker-compose.yml instead.
docker compose --env-file .env.loadtest \
  -f docker-compose.yml -f docker-compose.constrained-override.yml -f loadtest/docker-compose.loadtest.yml \
  up -d --build postgres valkey pgbouncer auth-api-1 auth-api-2 scan-api general-api worker caddy

# Wait for every service to report healthy:
docker compose --env-file .env.loadtest \
  -f docker-compose.yml -f docker-compose.constrained-override.yml -f loadtest/docker-compose.loadtest.yml ps
```

The `caddy` service depends on an external network, `tapiz-edge` (shared with the platform
gateway in real deployments) — create a throwaway one locally first if it does not already
exist: `docker network create tapiz-edge`.

Host ports (override via `.env` if any collide with something else already running):
`LOADTEST_POSTGRES_PORT` (default 55432), `LOADTEST_PGBOUNCER_PORT` (56432),
`LOADTEST_AUTH_API1_PORT` (58081), `LOADTEST_AUTH_API2_PORT` (58082),
`LOADTEST_SCAN_API_PORT` (58084), `LOADTEST_GENERAL_API_PORT` (58085),
`LOADTEST_WORKER_PORT` (58083), `LOADTEST_CADDY_PORT` (8090 — plain HTTP, path-routed across
the isolated lanes exactly like production, never 80/443).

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
  SEED_STUDENT_COUNT=500 npx tsx apps/api/scripts/modernization/seedLocalApp.ts --reset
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

Point k6 at Caddy's path-routed `:8090` endpoint, not at one lane's mapped port directly — hitting
a single container (e.g. `:58081`) only exercises that one lane and doesn't exercise the actual
routing this test is meant to validate:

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
attached. To reproduce Run 1's single-lane comparison instead, use
`LOADTEST_API_BASE_URL=http://host.docker.internal:58081` (hits `auth-api-1` directly).

## 4. Observe infrastructure state during/after the burst

Run these **while the k6 run from step 3 is in flight** (open a second terminal, `cd` back to
`apps/api/ops/vps`) to capture the actual state under load, not just after it settles:

```bash
# Container CPU/RAM
docker stats --no-stream

# PgBouncer pool/waiter state (working, non-interactively, since the ADMIN_USERS fix in
# ../docker-compose.yml — PGPASSWORD is required or psql prompts and blocks; use the same
# POSTGRES_PASSWORD value that's in .env.loadtest):
docker compose --env-file .env.loadtest -f docker-compose.yml -f docker-compose.constrained-override.yml -f loadtest/docker-compose.loadtest.yml \
  exec -e PGPASSWORD=<POSTGRES_PASSWORD from .env.loadtest> pgbouncer \
  psql -h 127.0.0.1 -p 5432 -U tapiz -d pgbouncer -c "SHOW POOLS;" -c "SHOW STATS;"

# PostgreSQL active connections
docker compose --env-file .env.loadtest -f docker-compose.yml -f docker-compose.constrained-override.yml -f loadtest/docker-compose.loadtest.yml \
  exec postgres psql -U tapiz -d tapiz -c "SELECT count(*), state FROM pg_stat_activity GROUP BY state;"

# Valkey memory/stats
docker compose --env-file .env.loadtest -f docker-compose.yml -f docker-compose.constrained-override.yml -f loadtest/docker-compose.loadtest.yml \
  exec valkey valkey-cli INFO memory
```

## 5. Verify Valkey AOF/RDB survives a restart

```bash
docker compose --env-file .env.loadtest -f docker-compose.yml -f docker-compose.constrained-override.yml -f loadtest/docker-compose.loadtest.yml \
  restart valkey
docker compose --env-file .env.loadtest -f docker-compose.yml -f docker-compose.constrained-override.yml -f loadtest/docker-compose.loadtest.yml \
  exec valkey valkey-cli DBSIZE
# Compare against DBSIZE noted before the restart — it must match (AOF replay on startup).
```

## 6. Teardown (removes the disposable volumes)

```bash
docker compose --env-file .env.loadtest -f docker-compose.yml -f docker-compose.constrained-override.yml -f loadtest/docker-compose.loadtest.yml down -v
```

## What this harness does NOT prove

- Real network latency, multi-host Caddy behavior on an actual VPS's network/disk, or how the
  measured numbers above would change with the VPS's actual CPU allocation — this run used
  Docker Desktop on a MacBook, not a real VPS.
- Off-host encrypted backup/restore (no backup automation exists yet — see ARCHITECTURE.md).
- Real GitHub Actions cron execution against a live `LMS_API_BASE_URL` — that is a separate,
  documented production-activation precondition (see `SEASONAL-RUNTIME-SWITCHING.md`), not
  something this local harness runs or can observe.
- Anything about DNS/TLS cutover, which never happens in this harness.

## What this harness DID prove (2026-09-06 runs)

- The burst-mode Compose stack actually builds and starts healthy end-to-end, including
  PgBouncer and the scheduler — this was previously unverified only because of a sandbox Docker
  Hub restriction, not a code problem (see git history for that earlier state).
- Two real bugs in `../docker-compose.yml`, both now fixed (see Status above): a build-context
  path that was one directory short, and a PgBouncer image tag that never existed.
- A shared login+scan lane (Runs 1-2) does not pass the 500-login + 50-QR-scan target scenario:
  it causes a real, reproducible ~5-second total outage (`503 no upstreams available` from Caddy,
  both replicas simultaneously) for any traffic in flight during the login burst, because
  bcryptjs CPU work starves the health-check endpoint alongside real requests.
- Isolating login (`auth-api-1`/`auth-api-2`) onto separate containers from QR scan (`scan-api`)
  and everything else (`general-api`) — same image, different Caddy path routing — fixes this
  (Run 3): 550/550 checks passed, 0 failures, 0 Caddy health-checker events, and QR scan latency
  actually improved (median ~2.7ms) because the scan lane's event loop is now structurally
  unreachable by the login burst's CPU cost. Login latency itself is unchanged (bcryptjs is still
  bcryptjs) — this fixes the outage, not the underlying hashing cost.
- This only covers the two traffic classes the original scenario named. Other CPU-heavy or
  long-running `general-api` routes (bulk import, schedule generation, report/PDF/Excel
  generation, bulk edits/exports, password reset) have not been profiled or load-tested and could
  cause the same kind of shared-fate problem on whichever lane they land on — see the note above
  this section for the recommended next audit.
