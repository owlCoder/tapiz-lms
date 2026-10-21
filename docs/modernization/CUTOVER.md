# Production cutover: PostgreSQL to Aiven MySQL (plan, not executed)

Status 2026-10-21: production serves only the migration notice (the owner's
blocker), `main` tracks `dev`, and nothing below has been run against production.
Every step that writes to a production system needs the owner's go-ahead at the
time it is run.

## Preconditions

- [ ] `dev` passes the checks in `CURRENT-PROGRESS.md` ("Provere pre push-a") and the
      MySQL integration tests (`TAPIZ_MYSQL_TEST=1`).
- [ ] A fresh local rehearsal from zero passes: guarded reset, `selectiveCopy.ts`
      with a new report, `npm run local:seed`, `npm run local:smoke`, scan burst
      (all accepted scans in MySQL within seconds, nothing left pending).
- [ ] Decisions on the 83 "review" tables (`schema-inventory.json`) and the 8
      production-only timetable tables are recorded. Anything needed at runtime
      (as `plan_definitions` was) is in the copy scope.
- [ ] Aiven MySQL: time zone tables loaded
      (`SELECT CONVERT_TZ(NOW(),'+00:00','Europe/Belgrade')` is not NULL), TLS CA in
      `DB_SSL_CA`, an application user without DDL rights for runtime and a
      separate migration user.
- [ ] Aiven Valkey: `maxmemory_policy=noeviction`, `frequent_snapshots` on
      (`apps/api/ops/vps/VALKEY-CONFIG.md`).
- [ ] Production Storage policy edits are applied (done 2026-10-21: no global
      expiry, `json`/`webp` allowed).
- [ ] The copy tool has a production-target mode. Today `selectiveCopy.ts` and
      `seedLocalApp.ts` write only to the dedicated local container and refuse
      anything else. A remote mode needs the same identity markers, an empty
      target check, TLS, and the same row-by-row comparison report.

## Freeze and drain (PostgreSQL side)

1. Keep the web notice in place; disable the Vercel crons/GitHub schedules that
   write (attendance and quiz flush can stay until step 3).
2. Drain write-behind data into PostgreSQL **before** switching: call
   `POST /api/attendance/flush` and `POST /api/knowledge/flush` (CRON secret) on the old API until
   both report nothing pending. Pending Valkey entries reference PostgreSQL
   session/attempt ids; after the switch they would be discarded as missing rows.
   Checked 2026-10-21 (read-only SCAN/SCARD on production Valkey, after the
   notice went up and before `main` was fast-forwarded to the MySQL code): no
   pending attendance or quiz entries. Since `main` now carries the MySQL build,
   draining through the old API would need the last PostgreSQL deployment
   restored first; with production blocked, nothing new can be buffered.
3. Confirm the Valkey pending sets are empty
   (`attendance:pending:sessions`, `quiz:submit:pending:set` under the production
   `CACHE_PREFIX`). Then flush the API's own cache namespace so no PostgreSQL-era
   ids are served from cache.

## Load and verify (MySQL side)

4. Apply the versioned migrations to the empty Aiven MySQL database
   (`npm run db:migrate` with the migration user). Never `db:push`.
5. Take the final READ ONLY source snapshot and load it with the production-target
   copy mode. Keep the report: every table must match column by column, formulas
   must evaluate identically, and `sourceModified` must be false.
6. Point the API's production env at MySQL (`DB_*`, `DB_SSL=true`, `DB_SSL_CA`),
   keep `STORAGE_SERVICE_URL`/secret, deploy `main`.
7. Smoke: sign-in per role, one QR scan end to end (row in MySQL within seconds),
   open/save a document (object in R2, pointer in MySQL), score sheet formulas,
   retention dry run (`POST /retention/run?dryRun=1`), document GC dry run.
8. Lift the web notice: restore the real entry as `index.html`, then drop `app.html`,
   the `mysql-local` app-entry plugin/`dist-app` build in `apps/web/vite.config.ts`
   and the `build:app`/`audit:bundle:app`/`audit:login:app` CI steps (back to
   `audit:bundle`/`audit:login`).
   Re-enable the safety-net crons.

## Rollback

- **Before step 8** (no user writes on MySQL yet): redeploy the last PostgreSQL
  build with its old env. PostgreSQL was only read, so it is intact. Discard the
  MySQL database or keep it for analysis.
- **After step 8**: there is no automatic rollback. Writes accepted on MySQL are
  not in PostgreSQL; returning to it without a reviewed reconciliation loses
  them. Prefer fixing forward; if a rollback is unavoidable, freeze again and
  decide per table what to carry back.
- PostgreSQL stays read-only and untouched as the protected copy until the owner
  decides to retire it.
