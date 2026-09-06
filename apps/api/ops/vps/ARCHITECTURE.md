# Tapiz VPS — target architecture

This is the intended production shape after the VPS migration. It is a design
record, not evidence that the cutover has occurred. Until cutover, the Aiven
database remains the production source and is **read-only** for every migration
inspection.

## Runtime boundary

```text
Internet
  -> one shared Caddy ingress
       -> Tapiz API replicas
       -> Aura Beats services

Tapiz private Docker network
  API -> PgBouncer (only in multi-replica mode) -> PostgreSQL
  API -> Valkey (AOF + RDB, no public port)
  scheduler -> API private HTTP cron routes
  worker -> attendance/quiz flush timers
```

Mail, PDF/Excel, storage, mailbox and telemetry services stay external in the
first phase. They do not use the Tapiz PostgreSQL database, so moving them is a
separate project. Ably is optional: it only provides document/deck presence.
Removing `ABLY_API_KEY` disables that decoration without disabling editing.

PostgreSQL remains the system of record. Do not replace it with MongoDB, MySQL
or another database: relational integrity and transactional attendance/billing
work are the core workload. Valkey remains required for atomic scan operations,
deduplication, pending attendance/quiz writes and security locks; it is not a
throwaway cache.

## Capacity modes

| Mode | API | DB path | Use for |
|---|---|---|---|
| Initial | 1 API process, `DB_POOL_MAX=10` | direct private PostgreSQL | normal traffic and a 150-scan burst |
| Burst | 2 API replicas, one dedicated worker | PgBouncer transaction pool, 12–15 real PostgreSQL connections | 500 password logins mixed with QR scans |

The burst mode is enabled only after a representative load test. It needs at
least 4 vCPU / 8 GB RAM when co-hosting Tapiz and Aura Beats, explicit container
memory limits, and exactly one worker instance. The API replicas must have
`DISABLE_BACKGROUND_WORKERS=true`; the worker is the only process that starts
the flush timers.

PgBouncer protects PostgreSQL from the sum of all application pools. It does
not make password verification faster and it is not a replacement for Node's
`pg.Pool`. Password login is CPU work, so multiple API processes are what keep
one login burst from monopolising a single Node event loop.

## Schedulers and GitHub Actions

Keep `.github/workflows/ci.yml`: it is a code-quality gate, not a Vercel
dependency. A future deploy workflow may run after its checks and either publish
an immutable image or SSH to the VPS to build/restart Compose.

Do not remove the current scheduled GitHub workflows until the VPS scheduler is
live and observed through a full schedule. The replacement is one private
`scheduler` container (or systemd timers) which calls the authenticated API
routes over the Docker network. It owns:

- attendance and quiz flush recovery;
- daily/weekly digests;
- retention;
- license reminders, invoice dunning, billing usage snapshots and storage quota
  alerts.

`pg_cron` is not the target scheduler. These jobs execute application rules and
external service calls, not just SQL. The legacy provider-specific `cron` schema
is deliberately excluded from the PostgreSQL restore.

After the private scheduler has run each cadence successfully, scheduled GitHub
workflows can be disabled or deleted. Keep their `workflow_dispatch` equivalent
as an authenticated VPS command/runbook, not as a second scheduler.

## Cutover safety rules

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

See [README.md](README.md) for the concrete migration order and
[SERVERLESS-REVERSION.md](SERVERLESS-REVERSION.md) if a future deployment must
return to serverless.
