# Backup and restore verification runbook

The LMS database is **TiDB** (MySQL-compatible). Nothing in this repository takes, stores or
restores a production backup automatically. This document says what to rely on, how to prove it
is restorable, and what must never be done without a separate approval.

**Hard rules**

- Never restore over, or replace, the production database without a separate, explicit approval
  from the owner for that specific action.
- Never connect a restore or verification tool to production with write privileges. The source is
  a read-only account or an export, the target is a disposable local server.
- Dumps contain real student data. Keep them encrypted, off-host, outside any repository.

## What is backed up, and by what

| Data | Backup of record | Notes |
|---|---|---|
| Database (`DB_NAME`) | The provider's managed backups, plus a logical export before any schema migration | Retention depends on the plan: verify it. |
| Valkey | Managed service | Holds pending attendance and quiz buffers and assistant locks; see `VALKEY-CONFIG.md`. Flush before planned maintenance. |
| Secrets (JWT, `CRON_SECRET`) | Owner's secret store | Losing them signs everyone out; restore them verbatim, never regenerate during an incident. |
| VPS | Nothing to back up | Stateless: images plus `.env`. |

## Export and verify

1. Export the database (TiDB Cloud: `ticloud serverless export create`, SQL format, or a
   `mysqldump --single-transaction` with a read-only account) and download it.
2. Load it into a disposable TiDB of the production version (`docker run pingcap/tidb:<version>`),
   with UTC defaults. The dumps of the TiDB export start with `SET NAMES binary`; a client that
   sends them as text must strip that line, or letters such as č, š and ž are lost.
3. Compare the copy with the source: tables, row counts and a content checksum per table (not only
   counts), `__drizzle_migrations` against `apps/api/drizzle`, and the collation
   (`utf8mb4_0900_bin`).
4. If the API is started against the copy, leave the mail, PDF, Excel and storage settings unset
   and use throwaway secrets: a restored dataset contains real email addresses.
5. Record the date, the comparison and any problem, then delete the disposable database.

## Planned maintenance and season switches

A season switch needs no restore, both runtimes use one database. Confirm a recent backup exists
before it and before any schema migration. Before planned maintenance, flush buffered writes
(`POST /api/attendance/flush`, `POST /api/knowledge/flush`, both with `CRON_SECRET`).

## Disaster recovery (every step needs approval)

Stop writes (`CUTOVER_WRITE_FREEZE` on the authoritative runtime), choose the recovery point,
restore **into a new cluster first**, verify it as above, then repoint `DB_*` on both runtimes.
