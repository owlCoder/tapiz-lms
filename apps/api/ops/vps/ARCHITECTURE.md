# Tapiz VPS — target architecture

This is the intended production shape after the VPS migration. It is a design
record, not evidence that the cutover has occurred. Until cutover, the Aiven
database remains the production source and is **read-only** for every migration
inspection.

## Status

This document mixes what is implemented and verified by an actual local run,
and what remains a plan blocked on a real VPS. Read every section with that
distinction in mind:

- **Implemented and verified by an actual local run (2026-09-06)**: the
  burst-mode Compose topology below (`api1`/`api2`/`worker`/`pgbouncer`/
  `scheduler`/`caddy`) was actually built and brought up healthy against
  disposable local volumes, the scheduler container ran and stayed healthy,
  and the k6 load test in `loadtest/README.md` was actually executed twice
  (once bypassing Caddy, once through it) with real recorded numbers.
  **The result: the 500-login + 50-QR-scan target scenario does not pass as
  architected today** — see `loadtest/README.md`'s Status section for the
  full numbers and root cause (a login burst starves both replicas' health
  endpoints at once, causing Caddy to evict them and return `503` to
  unrelated traffic for several seconds — a brief total outage, not just
  degraded latency). Getting this far also surfaced and fixed two real,
  previously-latent bugs in `docker-compose.yml` (a build-context path one
  directory short of the repo root, and a PgBouncer image tag that never
  existed on Docker Hub) — neither was caught by `docker compose config`
  alone, which validates YAML structure but not that paths/tags actually
  resolve.
- **Plan only, blocked on a real VPS/DNS/production approval**: the actual
  production cutover, off-host encrypted backups, real GitHub Actions cadence
  retirement, real multi-host network behavior, and anything in "Cutover
  safety rules" below. A mitigation for the burst-scenario finding above
  (more replicas, different health-check tuning, or a non-bcryptjs hashing
  implementation) is also not yet decided or implemented — see
  `loadtest/README.md`'s Status section for the candidate options.

## Runtime boundary

```text
Internet
  -> one shared Caddy ingress (the ONLY process bound to 80/443 on a host also
     running Aura Beats — see README.md's "Shared host" note)
       -> Tapiz API replicas (api1, api2)
       -> Aura Beats services

Tapiz private Docker network
  api1, api2 -> PgBouncer (burst mode only) -> PostgreSQL
  api1, api2, worker -> Valkey (AOF + RDB, no public port)
  scheduler -> Caddy's private :8080 listener -> api1/api2 (load-balanced,
               never a single hardcoded replica)
  worker -> attendance/quiz flush timers (the only process running them)
```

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
| Burst | `api1` + `api2` replicas, one `worker` | PgBouncer transaction pool, `DEFAULT_POOL_SIZE=12` + `RESERVE_POOL_SIZE=3` real PostgreSQL connections | 500 password logins mixed with 50 QR scans |

Burst mode is what `docker-compose.yml` implements today. It needs at least 4
vCPU / 8 GB RAM when co-hosting Tapiz and Aura Beats, explicit container memory
limits (already set per-service), and exactly one worker instance. `api1`/`api2`
both set `DISABLE_BACKGROUND_WORKERS=true`; `worker` is the only process that
starts the flush timers — see `apps/api/src/index.ts`'s existing
`DISABLE_BACKGROUND_WORKERS` gate, unchanged by this work.

PgBouncer protects PostgreSQL from the sum of all application pools. It does
not make password verification faster and it is not a replacement for Node's
`pg.Pool`. `bcryptjs` (this codebase's password hashing library) is a CPU-bound
pure-JS bcrypt implementation — its async API can cooperatively yield the event
loop, but a large login burst can still saturate a single Node process's CPU.
Multiple API processes spread that CPU cost across cores (measured: median
login latency roughly halved, ~30.0s to ~16.6s, going from 1 to 2 replicas
actually receiving traffic), but do not eliminate the problem: a login burst
still saturates each replica badly enough to starve its own health-check
endpoint, which caused Caddy to evict both replicas simultaneously and return
`503` to unrelated concurrent traffic (40 of 50 QR scans in the same burst)
for several seconds. PgBouncer plays no role in this bottleneck either way —
it only bounds the real Postgres connection count. See `loadtest/README.md`'s
Status section for the full run, exact numbers, and candidate mitigations.

**Per-process pool sizing** (`API_REPLICA_DB_POOL_MAX`, `WORKER_DB_POOL_MAX` in
`env.example`, default 5 each): 2 replicas + 1 worker × 5 = 15 client-side
connections into PgBouncer, comfortably under PgBouncer's own
`DEFAULT_POOL_SIZE=12` + `RESERVE_POOL_SIZE=3` = 15 real PostgreSQL connections,
itself well under `postgres`'s `max_connections=60`. Re-tune these three env
vars together if either budget changes — see `loadtest/README.md` for how to
observe actual PgBouncer pool/waiter counts before changing the defaults.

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
protected routes over Caddy's private `:8080` listener (load-balanced across
`api1`/`api2`, never a single hardcoded replica, so one replica restarting
never stalls a cadence). It persists last-run/failure state on the named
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

1. Back up and restore-test the Aiven PostgreSQL `public` and `billing` schemas;
   never run schema tools or writes against the source during preparation.
2. Export/restore Valkey data after final attendance and quiz flushes. Assistant
   locks are long-lived and must not be lost.
3. Preserve authentication/OAuth secrets for the first cutover, then rotate by
   a deliberate session-invalidating process later.
4. Run health, login, refresh, QR scan, quiz flush and external-service checks
   on a temporary hostname before DNS changes.
5. Keep Aiven intact and write-blocked for the rollback window; take an off-host
   encrypted backup from the new VPS before decommissioning it.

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
- Aiven stays fully untouched and write-blocked for the entire rollback window;
  nothing in this repository automates decommissioning it.

See [README.md](README.md) for the concrete migration order and
[SERVERLESS-REVERSION.md](SERVERLESS-REVERSION.md) if a future deployment must
return to serverless.
