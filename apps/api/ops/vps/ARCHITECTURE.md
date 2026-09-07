# Tapiz VPS — target architecture

This is the intended production shape after the VPS migration. It is a design
record, not evidence that the cutover has occurred. Until cutover, the AD
Sistem production PostgreSQL (`pg-odp-ad-sistem…`) remains the sole production
source and is **never connected to, read, or written** as part of this
migration-preparation work. The separate Aiven-hosted dev database
(`pg-tapiz-dev-…`) is not production either — it is read-only-audit-only here.
Every local simulation in this repo (schema push, seed, load test) uses only
brand-new disposable Docker Postgres/Valkey volumes, never either of the two
databases above.

## Seasonal dual-runtime model (permanent, not a one-way migration)

**Correction to the historical framing of this document and of
[SERVERLESS-REVERSION.md](SERVERLESS-REVERSION.md) (now
[SEASONAL-RUNTIME-SWITCHING.md](SEASONAL-RUNTIME-SWITCHING.md)):** earlier
material below describes the VPS as the eventual sole permanent production
target, with the Vercel serverless path being retired once cutover completes.
That assumption is retired. The actual target is a **permanent seasonal
architecture** with two intentionally supported production runtimes:

- **VPS mode** (this document's primary subject): authoritative during the
  active academic semester. Cheaper at high, sustained request volume; the
  traffic-isolated Compose topology below exists specifically for this mode.
- **Serverless mode**: Vercel Functions + Aiven PostgreSQL, authoritative
  during low-traffic periods. The VPS can be fully shut down while serverless
  is authoritative.

Aiven PostgreSQL stays a warm logical replica of the VPS database during VPS
season (`apps/api/ops/vps/replication/`), so switching back to serverless is a
controlled promotion with a verified WAL barrier, not a cold migration. See
[SEASONAL-RUNTIME-SWITCHING.md](SEASONAL-RUNTIME-SWITCHING.md) and the two
runbooks it links for the exact cutover procedures in both directions.

**Exactly one runtime is ever authoritative for writes.** This is enforced in
code, not just documented: `RUNTIME_KIND`/`ACTIVE_WRITE_RUNTIME` env vars
(`apps/api/src/shared/config.ts`'s `resolveRuntimeOwnership`) determine whether
a given process is write-authoritative; a mismatch (or a missing/invalid value
in production) makes the process a **standby** that fail-closes on every route
not explicitly allowlisted as health/docs (`runtimeOwnershipGate` middleware,
`RUNTIME_STANDBY` 503). A second, independent flag, `CUTOVER_WRITE_FREEZE`,
temporarily pauses new mutations on the *currently authoritative* runtime
during an active cutover, without stopping the background flush workers that
need to drain pending writes first (`cutoverFreezeGate` middleware,
`CUTOVER_FREEZE` 503). See the runtime ownership gate's own code comments for
the full fail-closed semantics, including the deliberate non-production
carve-out that keeps `npm run dev`/tests unaffected.

**Valkey is shared between both runtimes.** VPS no longer runs a local Valkey
container in production (removed from `docker-compose.yml`) — every VPS API
lane and the worker point at the same external Aiven Valkey instance
(`VALKEY_URL=rediss://...`) that the serverless runtime already uses. This
means there is no cross-runtime state-sharing problem to solve separately:
whichever runtime is authoritative reads/writes the one shared Valkey, and the
standby runtime's ownership gate prevents it from writing pending
attendance/quiz state or session-security state into that shared store while
it is not the writer. Local/disposable Valkey containers still exist, but only
in test and load-test Compose files (`ops/vps/loadtest/docker-compose.loadtest.yml`,
`ops/vps/replication/local-test/`), never in the production compose.

## Status

This document mixes what is implemented and verified by an actual local run,
and what remains a plan blocked on a real VPS. Read every section with that
distinction in mind:

- **Implemented and verified by an actual local run (2026-09-06)**: the
  traffic-isolated Compose topology below (`auth-api-1`/`auth-api-2`/
  `scan-api`/`general-api`/`worker`/`pgbouncer`/`caddy`) was
  actually built and brought up healthy against disposable local volumes, and
  the k6 load test in
  `loadtest/README.md` was actually executed three times against three
  successive topologies, with real recorded numbers each time:
  1. A single shared API container — severe login latency (median ~30.0s).
  2. Two shared API replicas (the original `api1`/`api2` design) — halved
     login latency (~16.6s median), but a login burst starved **both**
     replicas' health endpoints simultaneously, so Caddy evicted every
     upstream and returned `503` to unrelated QR scan traffic for several
     seconds — a brief total outage, not just degraded latency.
  3. **Traffic isolated by path onto separate containers** (login → `auth-api-1`/
     `auth-api-2` only, QR scan → `scan-api` only, everything else →
     `general-api`), all the same image, differing only in which container
     Caddy routes each path to. This is the topology `docker-compose.yml`
     implements today. Result: 550/550 checks passed, 0 failures, 0 Caddy
     health-checker eviction events, and QR scan latency actually improved
     (median ~2.7ms) because the scan lane's event loop became structurally
     unreachable by the login burst's CPU cost. **Login latency itself did not
     improve** (~16.6s median, unchanged) — this fixes the shared-fate outage,
     not the underlying `bcryptjs` CPU cost.
  Getting this far also surfaced and fixed two real, previously-latent bugs in
  `docker-compose.yml` (a build-context path one directory short of the repo
  root, and a PgBouncer image tag that never existed on Docker Hub) — neither
  was caught by `docker compose config` alone, which validates YAML structure
  but not that paths/tags actually resolve. See `loadtest/README.md`'s Status
  section for the full three-run comparison and exact numbers.
- **Deliberately out of scope, flagged for a follow-up audit, not implemented
  here**: this round only isolated the two traffic classes the original
  500-login + 50-QR-scan scenario named. `general-api` still carries every
  other route undifferentiated, including ones that are plausibly just as
  CPU/DB-heavy as login (bulk student import, PDF/Excel report generation,
  bulk edits/exports, password reset — also bcrypt) — none of these have
  been profiled or load-tested, and any of them
  could recreate the same shared-fate risk on whichever lane they land on.
  Before splitting `general-api` further, audit every endpoint by CPU/DB cost
  and expected request duration, then load-test the riskiest categories the
  same way this round did for login/scan.
- **Plan only, blocked on a real VPS/DNS/production approval**: the actual
  production cutover, off-host encrypted backups, real GitHub Actions cadence
  retirement, real multi-host network behavior, and anything in "Cutover
  safety rules" below. A `bcryptjs` replacement (thread-pool-based, compatible
  with the existing `$2a$`/`$2b$` hash format) remains a possible future step
  to address login latency itself, but requires a separate hash-compatibility
  test first — not implemented or decided here. Native `bcrypt` (libuv
  threadpool) has since replaced `bcryptjs` — see `GENERAL-API-AUDIT.md`'s
  "Third pass" — so this line is historical; do not read it as still-open.
- **Implemented and verified by an actual local run under a real 2 vCPU / 4 GB
  constraint (2026-09-07)** — this is a *separate, smaller* profile than the
  "at least 4 vCPU / 8 GB" unconstrained topology measured on 2026-09-06 above,
  added specifically to size a real small VPS rather than assume the
  unconstrained Docker Desktop default. Do not conflate the two: the
  2026-09-06 "500 logins + 50 scans, 0 failures" result was measured with no
  CPU/memory limits beyond the per-service `cpus`/`mem_limit` values already in
  `docker-compose.yml` (summing to ~10.25 vCPU / ~9.6 GB); it does **not**
  establish that 500 concurrent logins works on a 2 vCPU / 4 GB VPS. Under
  `docker-compose.constrained-override.yml`'s 2 vCPU / 4 GB budget:
  - **50-login burst: PASS** (50/50 logins succeeded, 5/5 QR scans succeeded)
    once CPU was reallocated toward the two login lanes (`auth-api-1`/
    `auth-api-2` at 0.7 vCPU each) after an initial proportional-split
    allocation failed completely.
  - **100-login burst: FAIL** (0/100 succeeded, every request timed out at
    k6's 30s ceiling) at the same allocation, run in the same k6 invocation
    immediately after the passing 50-login burst.
  - The bottleneck is CPU starvation on `bcryptjs`/native-`bcrypt` password
    verification, not PgBouncer or PostgreSQL: `docker stats` showed both
    login lanes pinned at their exact CPU cap for the full 30s duration, while
    `SHOW POOLS` (see PgBouncer note below) showed `cl_waiting=0` throughout —
    the connection pool was never queuing.
  - **Do not describe a 2 vCPU / 4 GB VPS as "500-login capable."** It is only
    measured, locally, as handling a ~50-concurrent-login burst; the ceiling
    between 50 and 100 concurrent logins on this profile is real and
    unresolved without either more real CPU or a confirmed less-concentrated
    arrival pattern. See `loadtest/README.md`'s "Status: constrained-profile
    sizing run" section for the full numbers.
  - The success that *is* established at this size: traffic isolation
    continues to prevent the shared-fate outage pattern found in the
    2026-09-06 unconstrained run — the CPU ceiling under constrained
    resources is a clean, bounded timeout on the login lane specifically, not
    a cross-lane 503 outage.
- **REAL OVH VALIDATION: NOT RUN — MANUAL ACTIVATION STEP.** Every capacity/
  sizing number in this document (2vCPU/4GB constrained profile, PgBouncer pool
  sizes, `max_slot_wal_keep_size`, load-test results) comes from local Docker
  Desktop testing only. None of it has been validated against the real target
  OVH host — Docker Desktop's CPU throttling and a real host's scheduler are
  not identical, so even the local pass/fail boundary above is directional,
  not a production capacity guarantee. Do not treat a clean local constrained
  run as production readiness — see `loadtest/README.md`'s labeling
  convention for how each run must be captioned.

## Runtime boundary

```text
Internet
  -> one shared Caddy ingress (the ONLY process bound to 80/443 on a host also
     running Aura Beats — see README.md's "Shared host" note)
       -> routed by path (see Caddyfile), narrowest match first:
            POST /api/auth/login              -> auth-api-1, auth-api-2
            POST /api/attendance/scan(-student)-> scan-api
            everything else                    -> general-api
       -> Aura Beats services

Tapiz private Docker network
  auth-api-1, auth-api-2, scan-api, general-api, worker -> PgBouncer
    (burst mode only) -> PostgreSQL
  GitHub Actions -> public ingress -> general-api (cron calls are
               general application traffic, never the login or scan lanes;
               GitHub Actions calls the public API the same way any other
               authenticated caller does, not through the private network)
  worker -> attendance/quiz flush timers (the only process running them)

External (shared with the serverless runtime)
  auth-api-1, auth-api-2, scan-api, general-api, worker -> Aiven Valkey (TLS,
    rediss://) — the same instance the Vercel serverless runtime uses. VPS runs
    no local Valkey container in production; see "Seasonal dual-runtime model"
    above.
```

The login/scan/general split (2026-09-06) exists specifically so a login
burst's `bcryptjs` CPU cost can never starve the QR scan lane's event loop or
health endpoint — see "Capacity modes" below for the measured before/after.
Splitting by container, not just by load-balancer weight, is what makes this
a structural guarantee rather than a tuning knob: `auth-api-1`/`auth-api-2`
being at 100% CPU has no way to affect `scan-api`'s own process.

Mail, PDF/Excel, storage, mailbox and telemetry services stay external in the
first phase. They do not use the Tapiz PostgreSQL database, so moving them is a
separate project. Ably has been fully removed (backend routes, SDK, frontend
presence UI, dependency) — it is not an optional decoration anymore, it does
not exist in this codebase at all.

PostgreSQL remains the system of record. Do not replace it with MongoDB, MySQL
or another database: relational integrity and transactional attendance/billing
work are the core workload. Valkey remains required for atomic scan operations,
deduplication, pending attendance/quiz writes and security locks; it is not a
throwaway cache.

## Capacity modes

| Mode | API | DB path | Use for |
|---|---|---|---|
| Initial | 1 API process (`api` service, not present when running burst mode), `DB_POOL_MAX=10` | direct private PostgreSQL | normal traffic and a 150-scan burst |
| Burst (traffic-isolated) | `auth-api-1` + `auth-api-2` (login only), `scan-api` (QR/manual scan only), `general-api` (everything else), one `worker` | PgBouncer transaction pool, `DEFAULT_POOL_SIZE=40` + `RESERVE_POOL_SIZE=10` real PostgreSQL connections | traffic-isolation itself measured passing 500 logins + 50 scans with 0 Caddy shared-fate failures on 2026-09-06 (see `loadtest/README.md` Run 3); native-bcrypt CPU ceiling at 500 simultaneous fresh logins is a separate, still-open capacity question — see "Connection budget" below and `GENERAL-API-AUDIT.md`'s "Third pass" |

An earlier, undifferentiated `api1`/`api2` burst design (both replicas serving
every route) was tried first and measured *not* passing this scenario — see
the Status section above and `loadtest/README.md`'s Run 1/Run 2 for why.

Burst mode is what `docker-compose.yml` implements today. It needs at least 4
vCPU / 8 GB RAM when co-hosting Tapiz and Aura Beats, explicit container memory
limits (already set per-service), and exactly one worker instance. Every API
lane (`auth-api-1`, `auth-api-2`, `scan-api`, `general-api`) sets
`DISABLE_BACKGROUND_WORKERS=true`; `worker` is the only process that starts the
flush timers — see `apps/api/src/index.ts`'s existing `DISABLE_BACKGROUND_WORKERS`
gate, unchanged by this work.

PgBouncer protects PostgreSQL from the sum of all application pools. It does
not make password verification faster and it is not a replacement for Node's
`pg.Pool`, and it played no role in the finding below either way — it only
bounds the real Postgres connection count. `bcryptjs` (this codebase's
password hashing library) is a CPU-bound pure-JS bcrypt implementation — its
async API can cooperatively yield the event loop, but a large login burst can
still saturate a Node process's CPU. Two replicas on a *shared* login+scan
lane spread that cost across cores (measured: median login latency roughly
halved, ~30.0s to ~16.6s) but did not eliminate the problem: each replica
still saturated badly enough to starve its own health-check endpoint, which
caused Caddy to evict every upstream simultaneously and return `503` to
unrelated concurrent QR scan traffic for several seconds — a shared-fate
outage, not just slower scans, because login and scan traffic shared the same
containers. **The fix implemented here is traffic isolation, not more
replicas or a looser health check**: login now runs only on `auth-api-1`/
`auth-api-2`, QR scan only on `scan-api`, so the login burst's CPU cost is
structurally confined to containers the scan lane never shares. Measured
result: 0 failures, 0 Caddy eviction events, QR scan latency actually
improved. Login latency itself is unchanged — `bcryptjs` still costs what it
costs; a thread-pool-based replacement remains a possible separate future
step, gated on a hash-compatibility test. See `loadtest/README.md`'s Status
section for the full three-run comparison and exact numbers.

**Per-lane pool sizing** (`AUTH_API_DB_POOL_MAX`, `SCAN_API_DB_POOL_MAX`,
`GENERAL_API_DB_POOL_MAX`, `WORKER_DB_POOL_MAX` in `env.example`, default 5
each): 4 API lanes + 1 worker × 5 = 25 client-side connections into PgBouncer.

**Measured 2026-09-06 (see `GENERAL-API-AUDIT.md`'s "Third pass" section) — the
former 12/3 PgBouncer budget was too small and was not actually reachable via
env var** (`docker-compose.yml` had `DEFAULT_POOL_SIZE: "12"` hardcoded, not
`${VAR:-12}`, so `.env`/shell overrides silently had no effect). Reproduced
directly: a 300-concurrent-login burst against the isolated auth lane failed
100%, every request dying on the client-side `connectionTimeoutMillis: 8000`
waiting for a PgBouncer server slot, while `postgres` itself measured
near-0% CPU throughout — the queue, not the database engine, was the
bottleneck. Fixed two ways: the compose file now reads
`PGBOUNCER_DEFAULT_POOL_SIZE`/`PGBOUNCER_RESERVE_POOL_SIZE` (real env vars,
defaulting to 40/10 = 50 real Postgres connections) instead of a hardcoded
12/3. 50 is still comfortably under this stack's disposable Postgres's
`max_connections=60`, leaving headroom for `worker` and a manual `psql`/
`pg_dump` session — re-verify against the target VPS Postgres's actual
`max_connections` before cutover,
since that number is a Postgres server setting, not something PgBouncer or
this repo controls. Re-tune all six pool-size env vars together if the lane
count or per-lane traffic changes — see `loadtest/README.md` for how to
observe actual PgBouncer pool/waiter counts (`SHOW POOLS`/`SHOW STATS`).
**Fixed**: the auto-generated `pgbouncer.ini` previously hardcoded
`admin_users = postgres`, but `userlist.txt` only ever contains a credential
for the real `DB_USER` (`tapiz`), so those admin commands were unreachable —
confirmed by actually running `SHOW POOLS` against the disposable stack and
getting `FATAL: not allowed`. `docker-compose.yml` now sets
`ADMIN_USERS: ${POSTGRES_USER:?set POSTGRES_USER}` so the already-configured
`tapiz` user is also the admin user; re-verified working (`psql -U tapiz -d
pgbouncer -c "SHOW POOLS;"` now returns real pool rows instead of an auth
error).

Fixing the pool size alone did not make the full 500-login target scenario
pass — see the "Third pass" section for the CPU-bound ceiling that surfaced
once the connection queue was no longer the limiting factor.

**PgBouncer transaction-pool-mode limitations**: no reliance on session state,
temp tables, or session-level `SET`/GUCs between statements — a connection can
be handed to a different client between transactions. `apps/api/src/Infrastructure/db/index.ts`
already avoids `statement_timeout` as a startup parameter for this reason (see
its own comment); `query_timeout` is used instead (client-side, no startup
parameter). No other session-state-dependent pattern was found in a repo-wide
grep during this work, but re-check before relying on any new multi-statement
transaction under burst mode.

### Connection budget for the full combined scenario (2026-09-06)

This is the complete accounting for burst mode: every process that can open a
PostgreSQL connection, the two distinct connection counts that matter (client
connections **into PgBouncer** vs. real backend connections **out of
PgBouncer into PostgreSQL**), and where backpressure actually shows up when
the budget is exceeded. **No pool parameter below was changed as part of
writing this section — the only actual change made from measurement was the
PgBouncer 12/3 → 40/10 fix already described above and in
`GENERAL-API-AUDIT.md`'s "Third pass."** Everything else here is arithmetic
over already-committed values, or an explicit "not yet measured."

**Two different connection counts — do not conflate them:**

- **HTTP/application concurrency** (k6 VUs, real concurrent logins/scans/API
  calls) has no fixed ceiling by itself — Node accepts as many in-flight HTTP
  requests as memory/event-loop time allow. This is *not* the same number as
  DB connections in flight, because most request time is spent on bcrypt CPU,
  JSON work, or waiting in a queue for a pool slot — not holding an open
  PostgreSQL transaction the whole time. A single PgBouncer transaction-mode
  slot serves many sequential HTTP requests over the life of a burst; it is
  not one slot per concurrent HTTP request.
- **Client-side `pg.Pool` connections** (`DB_POOL_MAX` per process, i.e.
  `AUTH_API_DB_POOL_MAX`/`SCAN_API_DB_POOL_MAX`/`GENERAL_API_DB_POOL_MAX`/
  `WORKER_DB_POOL_MAX`, default 5 each) are each process's own cap on how many
  TCP connections it opens *to PgBouncer*. These are cheap for PgBouncer to
  accept (`MAX_CLIENT_CONN=200` budgeted for exactly this) and do not
  correspond 1:1 to real PostgreSQL connections.
- **Real PostgreSQL backend connections** are what `DEFAULT_POOL_SIZE` +
  `RESERVE_POOL_SIZE` bounds, *per (user, database) pool*, in transaction pool
  mode — PgBouncer hands one real connection to one client only for the
  duration of a single transaction, then returns it to the pool for the next
  waiting client. This is the actually scarce resource, because PostgreSQL
  itself has one `max_connections` ceiling shared across every consumer on
  that instance, not just this app (any coexisting Aura Beats database is a
  separate PostgreSQL instance/container per `docker stats`' `aura-beats-postgres-1`
  seen during this session's tests, so it does not compete for the same
  `max_connections` — confirm this stays true on the real VPS, since two
  co-hosted apps sharing one Postgres server would change this section's math
  entirely).

**Per-process client-side budget (`MAX_CLIENT_CONN=200` ceiling, currently
far from binding):**

| Process | Instances | `DB_POOL_MAX` each | Client connections into PgBouncer |
|---|---|---|---|
| `auth-api-*` | 2 | 5 (`AUTH_API_DB_POOL_MAX`) | 10 |
| `scan-api` | 1 | 5 (`SCAN_API_DB_POOL_MAX`) | 5 |
| `general-api` | 1 | 5 (`GENERAL_API_DB_POOL_MAX`) | 5 |
| `worker` | 1 | 5 (`WORKER_DB_POOL_MAX`) | 5 |
| **Total** | | | **25 / 200 client-slot budget — 8x headroom** |

Backup/restore work (Phase 6) is a manual `pg_dump`/`psql` invocation run
directly against `postgres`'s own exposed-on-private-network port, or via
`docker compose exec postgres`, not through PgBouncer at all in this stack's
current design — it does not consume any of the 25/200 client-side budget or
the PgBouncer-side pool below, but it **does** consume one of PostgreSQL's own
`max_connections` slots directly against the same instance, for the duration
of the dump. This matters for the real-backend-slot math below, and is why
the backup runbook (Phase 6, `BACKUP-RESTORE-RUNBOOK.md`) explicitly calls for
a maintenance/write-freeze window for the *final* dump rather than assuming it
is free to run at arbitrary concurrency with live traffic.

**Real PostgreSQL backend budget** (this is the scarce one):

- PgBouncer: `DEFAULT_POOL_SIZE=40` + `RESERVE_POOL_SIZE=10` = **50 real
  connections**, per `(user, database)` — here that is a single `(tapiz,
  tapiz)` pool, since every lane authenticates as the same app user against
  the same database. This is shared across all 25 client-side connections
  above; transaction pool mode means the 25 never need their own dedicated
  real connection simultaneously, only while an actual transaction is
  in-flight.
- This disposable test stack's PostgreSQL measured `max_connections=60`
  (`SHOW max_connections;`, captured live during this session's tests). 50 of
  60 leaves **10 connections of headroom** for: GitHub Actions' own
  authenticated HTTP calls (which themselves flow through `general-api`'s pool,
  not a separate direct connection — see below), a manual `psql`/`pg_dump`
  session during backup, and PostgreSQL's own reserved superuser connections
  (`superuser_reserved_connections`, Postgres default 3, already counted
  inside that 60 by Postgres itself, not on top of it).
- **GitHub Actions cron calls do not open their own PostgreSQL connections.**
  They call authenticated HTTP routes (`CRON_SECRET`-protected) on the public
  API the same way any other client does, so their DB load is already
  accounted for inside `general-api`'s 5-connection client-side budget above,
  not an additional consumer of the 50-connection PgBouncer pool.
- **The real VPS's actual `max_connections` has not been measured** — this
  disposable test's `60` is whatever `edoburu/pgbouncer`'s paired Postgres
  image (or this stack's own `postgres` service defaults) happened to ship,
  not a deliberately-tuned production value. Before cutover, run `SHOW
  max_connections;` against the actual target Postgres and re-derive this
  section's headroom from the real number — do not assume 60 carries over.

**Failure/backpressure behavior when the budget is exceeded** (all directly
observed in this session's testing, not theoretical):

- **Client-side (`pg.Pool`) exhaustion**: a request whose process has already
  used all `DB_POOL_MAX` connections queues in `pg.Pool`'s own internal
  waiter list. If a real connection is not freed within
  `connectionTimeoutMillis` (8000 ms, `src/Infrastructure/db/index.ts`), the
  waiting query rejects with `Connection terminated due to connection
  timeout` — this is exactly the error this session's 300-login test
  produced before the PgBouncer pool size was corrected, and it is a
  clean, catchable application-level error (surfaces as the route's normal
  500 error path), not a crash or hang.
- **PgBouncer-side exhaustion**: if all `DEFAULT_POOL_SIZE + RESERVE_POOL_SIZE`
  real connections are checked out, PgBouncer queues the client connection
  request rather than rejecting it outright (this is the whole point of
  transaction pool mode) — from the application's point of view this looks
  identical to client-side exhaustion (the same 8 s `connectionTimeoutMillis`
  eventually fires client-side if PgBouncer's queue does not drain in time).
  `SHOW POOLS`'s `cl_waiting`/`sv_active` columns are the only way to tell the
  two apart from the PgBouncer side — **now observable**: `ADMIN_USERS` is set
  to the real `DB_USER` (see above), so `SHOW POOLS`/`SHOW STATS` return real
  data as `tapiz` instead of refusing SASL auth.
- **PostgreSQL-side exhaustion** (`max_connections` itself hit): did not occur
  in any test this session — PgBouncer's pool ceiling (50, or 12 before the
  fix) was always reached first, well under Postgres's 60. If PgBouncer's pool
  were ever sized at or above `max_connections`, Postgres would reject new
  backend connections with `FATAL: sorry, too many clients already`, which
  PgBouncer would surface to the application as a connection error — this
  path was never actually exercised and should not be assumed identical to
  the two behaviors above without a dedicated test.
- **What was actually the true bottleneck at 500 concurrent logins**, once
  the connection-budget was no longer the limiting factor: `auth-api-1`/
  `auth-api-2` process CPU (native bcrypt at cost factor 10, pinned at each
  replica's full `cpus: "2.00"` container limit) — a compute ceiling, not a
  connection-budget one. See `GENERAL-API-AUDIT.md`'s "Third pass" for the
  full writeup; this connection-budget section stops at "the DB layer was not
  the bottleneck once its own pool was sized correctly," it does not resolve
  the CPU ceiling, which is a separate, still-open capacity question.

**What must be monitored on the real VPS** (not yet wired to any alerting
channel — see the existing "Backup, restore-test and observability" section
below for that gap):

- PostgreSQL `pg_stat_activity` connection count and state breakdown
  (`active`/`idle`/`idle in transaction`), watched against the real
  `max_connections`.
- PgBouncer `SHOW POOLS` (`cl_active`, `cl_waiting`, `sv_active`, `sv_idle`) —
  once the admin-console auth gap above is fixed, since `cl_waiting > 0`
  sustained over time is the earliest real signal of the pool being
  undersized, well before client-side timeouts start firing.
- Per-lane container CPU (`docker stats` or the VPS's real equivalent) for
  `auth-api-1`/`auth-api-2` specifically — this session's evidence is that
  CPU saturation on the login lane, not the database, is what actually caused
  request failures at high concurrency.
- Client-side `Connection terminated due to connection timeout` error-rate in
  application logs (`LoginCandidateRepository.findCandidatesByEmail` and
  equivalents) as the concrete, already-logged signal of connection-budget
  pressure specifically, distinguishable from a CPU-bound 504 at the Caddy
  layer by which component logs the failure.

## Schedulers and GitHub Actions

Keep `.github/workflows/ci.yml`: it is a code-quality gate, not a Vercel
dependency. A future deploy workflow may run after its checks and either publish
an immutable image or SSH to the VPS to build/restart Compose — see
`.github/workflows/deploy-vps.yml` for a safely inert `workflow_dispatch`-only
template of both options (neither is activated).

**GitHub Actions is the sole scheduler, on both runtimes.** Every cadence —
attendance/quiz flush recovery, daily/weekly digests, retention, license
reminders, invoice dunning, billing usage snapshots, and storage quota alerts
— is driven by `.github/workflows/*.yml` calling the same `CRON_SECRET`-
protected routes against whichever runtime is currently authoritative
(`vars.LMS_API_BASE_URL`; see `CRONS.md` for the exact cadence table and
per-job details). This was already true operationally; a private local
`scheduler` container that replayed these same cadences against the VPS
independently existed at one point but was removed on `dev` as redundant —
GitHub Actions already covers every cadence it replayed, confirmed by a
byte-for-byte comparison of the two cadence tables, so the local replay added
no coverage, only a second thing that could drift out of sync with `CRONS.md`.

`pg_cron` is not used as the scheduler. These jobs execute application rules and
external service calls, not just SQL. The legacy provider-specific `cron` schema
is deliberately excluded from the PostgreSQL restore.

**Do not build a replacement local scheduler without a specific, measured gap
in GitHub Actions coverage.** Each workflow's `workflow_dispatch` trigger is
already a manual-fallback equivalent for ad hoc runs — trigger it from the
GitHub UI/CLI, or call the same authenticated route with `curl` directly
against the current runtime's base URL. No production observation of GitHub
Actions cadence reliability exists from this repository (it has no production
access) — this note describes the intended design, not a validated claim.

## Cutover safety rules (plan only — none of this has been executed)

**None of this touches the AD Sistem production database or the Aiven dev
database today.** These are the steps a real, separately-approved cutover
would need — writing them down now is not authorization to run them.

**Never a dual-writer window.** Both directional runbooks
([RUNBOOK-SEASON-START.md](RUNBOOK-SEASON-START.md),
[RUNBOOK-SEASON-END.md](RUNBOOK-SEASON-END.md)) structure the ownership handoff
so the old runtime is demoted to standby (`ACTIVE_WRITE_RUNTIME` flipped,
confirmed via a real `RUNTIME_STANDBY` 503) *before* the new runtime is
promoted. A brief window with zero writers is expected and safe; a window with
two writers is not and must never happen.

1. Back up and restore-test the AD Sistem production PostgreSQL `public` and
   `billing` schemas at cutover time; never run schema tools or writes against
   it during preparation, and never connect to it from this repo's local
   tooling before that deliberate, approved step.
2. Export/restore Valkey data after final attendance and quiz flushes. Assistant
   locks are long-lived and must not be lost.
3. Preserve authentication/OAuth secrets for the first cutover, then rotate by
   a deliberate session-invalidating process later.
4. Run health, login, refresh, QR scan, quiz flush and external-service checks
   on a temporary hostname before DNS changes.
5. Keep the AD Sistem production database intact and write-blocked for the
   rollback window; take an off-host encrypted backup from the new VPS before
   decommissioning it.

## Backup, restore-test and observability (plan only)

- **PostgreSQL backup**: must be encrypted and stored off-host — a same-disk
  Docker volume snapshot is not a backup. No backup automation exists in this
  Compose stack yet; this is a documented requirement for the real VPS, not
  something implemented here.
- **Valkey backup**: no longer a VPS-local concern — Valkey is the shared
  external Aiven instance (see "Seasonal dual-runtime model" above), so its
  backup/durability is Aiven's managed responsibility, not a VPS Compose
  volume. Assistant locks and pending attendance/quiz buffers are still
  long-lived state, not disposable cache; confirm Aiven's own backup/durability
  guarantees for Valkey meet this before relying on it as authoritative during
  an extended VPS-authoritative season.
- **Restore-test procedure**: every backup must be restored into a disposable
  environment and verified (schema/table/row counts, sequences, constraints)
  before it is trusted. The full two-pass procedure (a disposable
  staging/compatibility restore first, fully side-effect-blocked, then a
  separate final maintenance-window dump/restore that actually becomes
  production) is now written out in
  [BACKUP-RESTORE-RUNBOOK.md](BACKUP-RESTORE-RUNBOOK.md) — this is currently a
  manual runbook for the real cutover, not an automated job.
- **What already exists locally**: per-service `healthcheck` blocks for every
  Compose service, observed actually passing in a real running stack on
  2026-09-06 (see "Status" above), and `json-file` log rotation (`max-size:
  10m`, `max-file: 3`) via the shared `x-logging` anchor (already implemented,
  unchanged by this work).
- **What is still a gap even for the local stack**: no alerting exists for
  backup failure, GitHub Actions cron job failure beyond the workflow run's
  own log/status, or host-level disk/memory pressure. Wiring these to a real
  alerting channel
  (email/Slack/pager) is out of scope for a Compose-only local setup and is a
  VPS-level operational task.
- **Cutover secret preservation**: JWT, refresh, OAuth, WebAuthn and
  `CRON_SECRET` values must be copied verbatim from current production into the
  new VPS `.env` on first cutover — rotating any of them at cutover time logs
  out every session and breaks every OAuth client mid-flight. Rotate
  deliberately, later, as a separate change.
- **Pre-DNS-change checklist** (verify all of these on a temporary hostname
  before moving `api.tapiz.site`): CORS origins (`CLIENT_URL`), WebAuthn RP ID
  and origins (`WEBAUTHN_RP_ID`/`WEBAUTHN_ORIGINS`), every OAuth client's
  redirect URLs, the full external-service endpoint inventory (mail, storage,
  PDF/Excel, mailbox, telemetry — none of these move as part of this work), and
  that public TLS actually terminates correctly through Caddy on the new host.
- The AD Sistem production database stays fully untouched and write-blocked for
  the entire rollback window; nothing in this repository automates
  decommissioning it.

See [README.md](README.md) for the short migration-order pointer,
[BACKUP-RESTORE-RUNBOOK.md](BACKUP-RESTORE-RUNBOOK.md) for the full two-pass
backup/restore/cutover procedure, and
[SEASONAL-RUNTIME-SWITCHING.md](SEASONAL-RUNTIME-SWITCHING.md) for the
seasonal-runtime background plus links to `RUNBOOK-SEASON-START.md` and
`RUNBOOK-SEASON-END.md`, the two directional cutover runbooks.

The remaining non-auth/non-scan workload classification and test order live in
[GENERAL-API-AUDIT.md](GENERAL-API-AUDIT.md). Do not treat the scan isolation
result as proof that bulk imports, solvers, archives or reports are safe on the
general lane.
