# Backup and restore verification runbook (plan only — nothing here has been executed)

The LMS database is **managed Aiven MySQL 8.4**. Backups are Aiven's, not the
VPS's: nothing in this repository takes, stores or restores a production backup
automatically. This document says what to rely on, how to prove it is
restorable, and what must never be done without a separate approval.

**Hard rules**

- Never run a destructive restore (restoring over, forking into, or replacing the
  production service or its database) without a separate, explicit approval from
  the owner for that specific action.
- Never connect a restore or verification tool to production with write
  privileges. Use a read-only account (or an Aiven fork/backup copy) as the
  source, and a disposable local MySQL as the target.
- Dumps contain real student data. Keep them encrypted, off-host, outside any
  repository, and delete them after the verification.
- The former PostgreSQL production database is only a read-only migration source
  (`docs/modernization/`). It is not part of this runbook.

## What is backed up, and by what

| Data | Backup of record | Notes |
|---|---|---|
| MySQL (`DB_NAME`) | Aiven managed backups and point-in-time recovery (PITR) | Retention, backup frequency and PITR window depend on the plan: **verify on the Aiven plan.** |
| Valkey | Aiven managed service | Holds pending attendance/quiz buffers and assistant locks; confirm durability settings per `VALKEY-CONFIG.md`. Flush before any planned maintenance. |
| Secrets (JWT, OAuth, WebAuthn, `CRON_SECRET`) | Owner's secret store (not this repo) | Losing them logs out every session; restore them verbatim, never regenerate during an incident. |
| VPS | Nothing to back up | Stateless: images plus `.env`. Caddy's `caddy_data` volume only caches certificates. |

## Verification restore (optional, periodic, non-destructive)

Goal: prove a backup is usable and the schema matches the migrations, without
touching production.

1. Obtain a consistent copy of the data, either way:
   - Preferred: restore an Aiven backup into a **new, separate** Aiven service
     (a fork) or use Aiven's own restore test, then dump from that copy; or
   - Logical dump with a read-only account:
     `mysqldump --single-transaction --no-tablespaces --set-gtid-purged=OFF --routines --triggers --hex-blob -h <host> -P <port> -u <readonly_user> -p --ssl-mode=VERIFY_CA --ssl-ca=<ca.pem> <db> > tapiz.sql`
     (`--single-transaction` gives a consistent snapshot without locking InnoDB
     tables; run it off-peak, since it opens one more connection against the
     plan's `max_connections`).
2. Create a disposable local MySQL 8.4 (`ops/local-mysql`, or any local
   container) with `utf8mb4` / `utf8mb4_0900_bin` and UTC defaults. Load the dump
   there. Never point the load at an Aiven host.
3. Verify: table count and per-table row counts for identity, attendance, grades,
   knowledge and billing tables against the source; `__drizzle_migrations` matches
   the files in `apps/api/drizzle`; foreign keys and unique indexes exist; the
   collation is `utf8mb4_0900_bin` (a different collation silently changes
   case/accent comparisons). AUTO_INCREMENT values are restored with the table
   definition, so there is no sequence reconciliation step as there was on
   PostgreSQL.
4. Optionally start the API against the copy with side effects blocked: leave
   `MAIL_SERVICE_URL`, `STORAGE_SERVICE_URL`, `PDF_SERVICE_URL`,
   `EXCEL_SERVICE_URL` and billing provider credentials unset, use fresh throwaway
   JWT/OAuth/`CRON_SECRET` values, and bind to localhost only. A restored dataset
   contains real email addresses and storage keys; nothing may send mail or touch
   real storage.
5. Record the outcome (date, backup id or dump timestamp, row-count comparison,
   problems), then destroy the dump and the disposable database.

## Planned maintenance and season switches

A season switch does not need a backup-and-restore (both runtimes share one
database), but confirm a recent Aiven backup exists before it and before any
approved schema migration. Before a planned maintenance window, flush buffered
writes (`POST /api/attendance/flush`, `POST /api/knowledge/flush`, both
`CRON_SECRET`-protected) so Valkey holds nothing that exists nowhere else.

## Disaster recovery (requires explicit approval for every step)

If production data is lost or corrupted: stop writes (set `CUTOVER_WRITE_FREEZE`
on the authoritative runtime), decide the recovery point, and use Aiven PITR or a
backup restore **into a new service first**, verify it as above, then repoint
`DB_HOST`/`DB_*` on both runtimes. Repointing and any restore over the live
service are separate approvals. Preserve the existing secrets verbatim.

## Not covered

- Scheduled, unattended verification restores and alerting on their failure: a
  documented gap (`ARCHITECTURE.md`, "Backup, restore-test and observability").
- The exact choice of encryption tool and off-host store for dumps.
