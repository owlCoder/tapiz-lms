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

## Status

This document mixes what is implemented and verified by an actual local run,
and what remains a plan blocked on a real VPS. Read every section with that
distinction in mind:

- **Implemented and verified by an actual local run (2026-09-06)**: the
  traffic-isolated Compose topology below (`auth-api-1`/`auth-api-2`/
  `scan-api`/`general-api`/`worker`/`pgbouncer`/`scheduler`/`caddy`) was
  actually built and brought up healthy against disposable local volumes, the
  scheduler container ran and stayed healthy, and the k6 load test in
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
  test first — not implemented or decided here.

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
  auth-api-1, auth-api-2, scan-api, general-api, worker -> Valkey
    (AOF + RDB, no public port)
  scheduler -> Caddy's private :8080 listener -> general-api (cron calls are
               general application traffic, never the login or scan lanes)
  worker -> attendance/quiz flush timers (the only process running them)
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
| Burst (traffic-isolated) | `auth-api-1` + `auth-api-2` (login only), `scan-api` (QR/manual scan only), `general-api` (everything else), one `worker` | PgBouncer transaction pool, `DEFAULT_POOL_SIZE=12` + `RESERVE_POOL_SIZE=3` real PostgreSQL connections | 500 password logins mixed with 50 QR scans — measured passing (0 failures) at this topology on 2026-09-06, see `loadtest/README.md` |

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
`max_connections=60`, leaving headroom for `worker`+`scheduler` — re-verify
against the target VPS Postgres's actual `max_connections` before cutover,
since that number is a Postgres server setting, not something PgBouncer or
this repo controls. Re-tune all six pool-size env vars together if the lane
count or per-lane traffic changes — see `loadtest/README.md` for how to
observe actual PgBouncer pool/waiter counts (`SHOW POOLS`/`SHOW STATS`, note
the `admin_users = postgres` in the auto-generated `pgbouncer.ini` currently
has no matching credential in `userlist.txt`, so those admin commands are
presently unreachable in this stack — a separate, lower-priority gap, since
app traffic authenticates as `tapiz` and does not go through the admin
console at all).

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

## Schedulers and GitHub Actions

Keep `.github/workflows/ci.yml`: it is a code-quality gate, not a Vercel
dependency. A future deploy workflow may run after its checks and either publish
an immutable image or SSH to the VPS to build/restart Compose — see
`.github/workflows/deploy-vps.yml` for a safely inert `workflow_dispatch`-only
template of both options (neither is activated).

**Implemented**: a private `scheduler` container
(`apps/api/ops/vps/scheduler/`) that replays the same cadences as
`.github/workflows/*.yml` — attendance/quiz flush recovery, daily/weekly
digests, retention, license reminders, invoice dunning, billing usage
snapshots, and storage quota alerts — by calling the same `CRON_SECRET`-
protected routes over Caddy's private `:8080` listener, which routes into
`general-api` (cron calls are general application traffic, never the login or
scan lanes — see "Runtime boundary" above). It persists last-run/failure
state on the named
`scheduler_state` volume so a container restart does not lose today's history,
retries a failing job up to 3 times with a 5s delay, and logs every outcome as
structured JSON. See `scheduler/jobs.json` for the exact cadence table and
`scheduler/scheduler.mjs` for the implementation.

`pg_cron` is not used as the scheduler. These jobs execute application rules and
external service calls, not just SQL. The legacy provider-specific `cron` schema
is deliberately excluded from the PostgreSQL restore.

**Do not remove or disable the current scheduled GitHub workflows based on this
local implementation alone.** They may only be turned off after the VPS
scheduler has been observed successfully running every cadence in a real,
long-running environment — something a local-only Compose run cannot prove,
since it never stays up for a real monthly/weekly/daily cycle unattended. Keep
each workflow's `workflow_dispatch` trigger as a documented manual-fallback
equivalent even after that point: run `docker compose exec scheduler node -e
"..."` to trigger one job's `runJob()` directly, or call the same authenticated
route with `curl` from inside the VPS — never delete the GitHub fallback
without substituting one of these two documented equivalents.

## Cutover safety rules (plan only — none of this has been executed)

**None of this touches the AD Sistem production database or the Aiven dev
database today.** These are the steps a real, separately-approved cutover
would need — writing them down now is not authorization to run them.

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
- **Valkey backup**: the RDB/AOF files under the `valkey_data` volume must also
  be backed up off-host and encrypted — assistant locks and pending
  attendance/quiz buffers are long-lived state, not disposable cache. Same gap
  as PostgreSQL: documented requirement, not yet automated.
- **Restore-test procedure**: every backup must be restored into a disposable
  environment and verified (schema/table/row counts, sequences, constraints)
  before it is trusted — this is currently a manual runbook step for the real
  cutover (see README.md's migration order), not an automated job.
- **What already exists locally**: per-service `healthcheck` blocks for every
  Compose service, observed actually passing in a real running stack on
  2026-09-06 (see "Status" above), and `json-file` log rotation (`max-size:
  10m`, `max-file: 3`) via the shared `x-logging` anchor (already implemented,
  unchanged by this work).
- **What is still a gap even for the local stack**: no alerting exists for
  backup failure, scheduler job failure beyond its own structured log line, or
  host-level disk/memory pressure. Wiring these to a real alerting channel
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

See [README.md](README.md) for the concrete migration order and
[SERVERLESS-REVERSION.md](SERVERLESS-REVERSION.md) if a future deployment must
return to serverless.

The remaining non-auth/non-scan workload classification and test order live in
[GENERAL-API-AUDIT.md](GENERAL-API-AUDIT.md). Do not treat the scan isolation
result as proof that bulk imports, solvers, archives or reports are safe on the
general lane.
