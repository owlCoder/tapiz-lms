# Tapiz VPS — target architecture

Design record for the VPS runtime. It is not evidence that any production
activation has happened. The VPS runs **only the API lanes, the worker and
(optionally) Caddy**. The database is the managed **Aiven MySQL 8.4** service
and Valkey is the shared external **Aiven Valkey** service; neither runs on the
VPS. The old PostgreSQL production database is a read-only migration source
(`docs/modernization/`) and no longer part of this architecture.

## Seasonal dual-runtime model (permanent)

Two production runtimes are intentionally supported:

- **VPS mode**: authoritative during the active academic semester. Cheaper at
  high, sustained request volume; the traffic-isolated Compose topology below
  exists for this mode.
- **Serverless mode**: Vercel Functions, authoritative during low-traffic
  periods. The VPS can be fully shut down.

**Both runtimes use the same Aiven MySQL database and the same Aiven Valkey
instance.** There is nothing to replicate, dump or promote when switching:
a season switch only moves API traffic (and the write-authority flags) between
runtimes. See [SEASONAL-RUNTIME-SWITCHING.md](SEASONAL-RUNTIME-SWITCHING.md),
[RUNBOOK-SEASON-START.md](RUNBOOK-SEASON-START.md) and
[RUNBOOK-SEASON-END.md](RUNBOOK-SEASON-END.md).

**Exactly one runtime is write-authoritative at a time.** Sharing the database
makes this more important, not less: two writers would hit the same rows and the
same Valkey buffers. It is enforced in code: `RUNTIME_KIND`/`ACTIVE_WRITE_RUNTIME`
(`apps/api/src/shared/config.ts`'s `resolveRuntimeOwnership`) make a mismatching
or unset process a **standby** that fail-closes every non-health/docs route
(`runtimeOwnershipGate`, `RUNTIME_STANDBY` 503). `CUTOVER_WRITE_FREEZE` pauses new
mutations on the authoritative runtime during a handoff while flush workers keep
draining (`cutoverFreezeGate`, `CUTOVER_FREEZE` 503). Non-production processes
(`npm run dev`, tests) are carved out.

**Valkey is shared too.** Every lane and the worker use the same
`VALKEY_URL=rediss://...`; the standby runtime's ownership gate keeps it from
writing pending attendance/quiz or session-security state. Disposable local
Valkey/MySQL containers exist only in test and load-test Compose files
(`loadtest/docker-compose.loadtest.yml`, `ops/local-mysql`).

## Status

- **Measured locally on 2026-09-06/07 against the former PostgreSQL stack**
  (Docker Desktop, not the real host). Treat the numbers as directional for the
  application tier only; the database tier has since changed to Aiven MySQL, so
  re-run the k6 harness (`loadtest/README.md`) before quoting any capacity number.
  1. One shared API container: median login latency ~30.0 s.
  2. Two shared replicas: ~16.6 s median, but a login burst starved both health
     endpoints, Caddy evicted every upstream and QR scan traffic got `503`.
  3. **Traffic isolated by path onto separate containers** (login ->
     `auth-api-1`/`auth-api-2`, QR scan -> `scan-api`, everything else ->
     `general-api`; same image): 550/550 checks passed, 0 Caddy evictions, scan
     median ~2.7 ms. Login latency itself did not improve (password hashing is
     CPU-bound; native `bcrypt` has since replaced `bcryptjs`, see
     `GENERAL-API-AUDIT.md`). This is the topology `docker-compose.yml` defines.
- **2 vCPU / 4 GB constrained profile** (`docker-compose.constrained-override.yml`,
  local simulation): a 50-login burst passed once CPU was shifted to the login
  lanes (0.7 vCPU each); a 100-login burst failed (every request hit k6's 30 s
  ceiling). The bottleneck was login-lane CPU, not the database. Do not describe
  a 2 vCPU / 4 GB VPS as "500-login capable". Traffic isolation still turned the
  ceiling into a bounded timeout on the login lane instead of a cross-lane outage.
- **Real-host validation: not run.** Every sizing number comes from local Docker
  Desktop. Directional only; see `loadtest/README.md` for labeling.
- **Out of scope so far:** `general-api` still carries every other route
  (bulk imports, PDF/Excel reports, password reset, ...) undifferentiated. Profile
  and load-test those before splitting it further; see `GENERAL-API-AUDIT.md`.

## Runtime boundary

```text
Internet
  -> one shared Caddy ingress (the ONLY process bound to 80/443 on a host also
     running Aura Beats — see README.md's "Shared host" note)
       -> routed by path (see Caddyfile), narrowest match first:
            POST /api/auth/login               -> auth-api-1, auth-api-2
            POST /api/attendance/scan(-student)-> scan-api
            everything else                    -> general-api
       -> Aura Beats services

Tapiz private Docker network
  auth-api-1, auth-api-2, scan-api, general-api, worker (no local database)
  GitHub Actions -> public ingress -> general-api (cron calls are ordinary
               authenticated traffic, never the login or scan lanes)
  worker -> attendance/quiz flush timers (the only process running them)

External (shared with the serverless runtime)
  every lane and the worker -> Aiven MySQL 8.4 (TLS, DB_SSL=true + DB_SSL_CA)
  every lane and the worker -> Aiven Valkey (TLS, rediss://)
```

Splitting by container, not just by load-balancer weight, is what makes login
isolation a structural guarantee: `auth-api-*` at 100% CPU cannot affect
`scan-api`'s process or its health endpoint.

Mail, PDF/Excel, storage, mailbox and telemetry services stay external and do
not use the LMS database. MySQL is the system of record; Valkey remains required
for atomic scan operations, deduplication, pending attendance/quiz writes and
security locks and is not a throwaway cache (`VALKEY-CONFIG.md`).

## Capacity modes

| Mode | API | DB path | Use for |
|---|---|---|---|
| Initial | 1 API process (`api` service, not present when running burst mode), `DB_POOL_MAX=10` | direct to Aiven MySQL | normal traffic and a 150-scan burst |
| Burst (traffic-isolated) | `auth-api-1` + `auth-api-2` (login only), `scan-api` (QR/manual scan only), `general-api` (everything else), one `worker` | direct to Aiven MySQL, per-lane `*_DB_POOL_MAX` (default 5 each) | what `docker-compose.yml` defines today; isolation measured passing 500 logins + 50 scans on 2026-09-06 (see Status); the native-bcrypt CPU ceiling at 500 simultaneous fresh logins is a separate, open capacity question (`GENERAL-API-AUDIT.md`) |

Burst mode needs at least 4 vCPU / 8 GB RAM when co-hosting Tapiz and Aura
Beats, explicit container limits (set per service) and exactly one worker. Every
API lane sets `DISABLE_BACKGROUND_WORKERS=true`; only `worker` starts the flush
timers (`apps/api/src/index.ts`).

## Connection budget

There is no connection proxy on the VPS: each process holds its own mysql2 pool
straight to Aiven MySQL (a proxy is added only after measured pool saturation or
before multiple replicas, per `apps/api/CLAUDE.md`).

- Pools on this host: 4 API lanes + 1 worker (`AUTH_API_DB_POOL_MAX`,
  `SCAN_API_DB_POOL_MAX`, `GENERAL_API_DB_POOL_MAX`, `WORKER_DB_POOL_MAX`) = with
  the defaults, 25 connections in burst mode (`auth-api-*` counts twice).
- **The budget is the Aiven MySQL plan's `max_connections`, split between the
  two runtimes.** The Vercel runtime opens its own pools (`DB_POOL_MAX`, default
  1 per function instance, scaling with concurrency), and only one runtime
  is write-authoritative at a time but the standby may still serve health
  checks. Reserve headroom for the cron-triggered calls (they flow through
  `general-api`, not a separate connection), `npm run db:migrate`, admin/psql-style
  sessions and Aiven's own reserved connections.
- Do not assume a number: read the plan's actual limit (`SHOW VARIABLES LIKE
  'max_connections'` with an operator account, or the Aiven console) and
  re-derive the sums. **Value: verify on the Aiven plan.**
- Failure behaviour: a request whose process has used all `DB_POOL_MAX`
  connections queues in the pool and fails with a connection-timeout error if
  none frees up within the configured timeout (`src/Infrastructure/db/index.ts`);
  this surfaces as the route's normal 500 path, not a crash. If the server's
  `max_connections` itself is hit, new connects fail with MySQL error 1040 (not
  exercised in any test so far).
- Previously measured: at high login concurrency the true bottleneck was
  `auth-api-*` CPU (native bcrypt, pinned at the container limit), not
  connections (`GENERAL-API-AUDIT.md`, "Third pass"). Re-check that on MySQL.

**Monitor on the real host** (no alerting is wired yet): connection count versus
the plan limit (Aiven metrics, or `SHOW STATUS LIKE 'Threads_connected'`), slow
queries and replica/standby lag if the plan has a standby, per-lane container CPU
for `auth-api-*`, and the application-level connection-timeout error rate.

## Schedulers and GitHub Actions

Keep `.github/workflows/ci.yml`: it is a quality gate, not a Vercel dependency.
`.github/workflows/deploy-vps.yml` is an inert `workflow_dispatch` template for
publishing an image or restarting Compose over SSH (neither activated).

**GitHub Actions is the sole scheduler, on both runtimes.** Every cadence
(attendance/quiz flush recovery, digests, retention, license reminders, invoice
dunning, billing usage snapshots, storage quota alerts) is driven by
`.github/workflows/*.yml` calling the `CRON_SECRET`-protected routes on whichever
runtime is authoritative (`vars.LMS_API_BASE_URL`; cadence table in `CRONS.md`).
No database-level scheduler is used (the former `pg_cron` jobs were removed with
PostgreSQL). Do not build a replacement local scheduler without a measured gap
in GitHub Actions coverage; a workflow's `workflow_dispatch` or an authenticated
`curl` is the manual fallback. No production observation of GitHub Actions
cadence reliability exists from this repository.

## Activation safety rules (plan only — none of this has been executed)

Writing these down is not authorization to run them.

- **Never a dual-writer window.** The runbooks demote the old runtime to standby
  (`ACTIVE_WRITE_RUNTIME` flipped, confirmed by a real `RUNTIME_STANDBY` 503)
  *before* the new runtime is promoted. Zero writers briefly is safe; two writers
  is not.
- Preserve authentication secrets (JWT, refresh, OAuth, WebAuthn, `CRON_SECRET`)
  verbatim between runtimes; rotating any logs out every session and breaks OAuth
  clients. Rotate later, deliberately.
- Before moving `api.tapiz.site` or `LMS_API_BASE_URL`, verify on a temporary
  hostname: health, login, refresh, QR scan, quiz flush, CORS origins
  (`CLIENT_URL`), WebAuthn RP ID/origins, OAuth redirect URLs, external-service
  endpoints and public TLS through Caddy.
- Schema changes are a separate, approved step (`npm run db:migrate` from
  `apps/api`); never run them as part of a season switch. Migrate first, then
  deploy code that needs it, so both runtimes stay compatible with the one
  database.

## Backup, restore-test and observability

- **Database**: Aiven MySQL managed backups and point-in-time recovery are the
  backup of record (retention and PITR window: verify on the Aiven plan). An
  optional logical `mysqldump --single-transaction` into a disposable local MySQL
  proves restorability. No backup is stored on the VPS. Procedure:
  [BACKUP-RESTORE-RUNBOOK.md](BACKUP-RESTORE-RUNBOOK.md).
- **Valkey**: also Aiven-managed, not a VPS volume. Assistant locks and pending
  attendance/quiz buffers are long-lived state; confirm the plan's durability
  settings (`VALKEY-CONFIG.md`).
- **Already present**: per-service `healthcheck` blocks and `json-file` log
  rotation (`x-logging`, 10m x 3).
- **Gaps**: no alerting for backup/restore verification, failed GitHub Actions
  cron runs beyond the workflow's own status, or host disk/memory pressure; these
  are VPS-level operational tasks.

See [README.md](README.md) for the short overview,
[BACKUP-RESTORE-RUNBOOK.md](BACKUP-RESTORE-RUNBOOK.md) for backup and restore
verification, and [SEASONAL-RUNTIME-SWITCHING.md](SEASONAL-RUNTIME-SWITCHING.md)
for the switching procedure. Workload classification for the general lane lives
in [GENERAL-API-AUDIT.md](GENERAL-API-AUDIT.md); the scan isolation result is
not proof that bulk imports, solvers, archives or reports are safe there.
