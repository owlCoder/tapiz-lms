# Production cutover: PostgreSQL to Aiven MySQL

Status 2026-10-21: production serves only the migration notice, `main` tracks
`dev`, and the production MySQL is loaded and verified (steps 4 and 5). The traffic
switch (steps 6 to 8) has not been run. Every step that writes to a production
system needs the owner's go-ahead at the time it is run.

## Preconditions

- [x] Aiven MySQL is LMS-only (other product databases backed up and dropped,
      `tapizmailbox` kept); Vercel keeps only the LMS projects (API, web, pdf,
      excel, mail, mailbox, storage). Sentinel telemetry env vars were removed from
      `tapiz-rest-api` and `tapiz`.
- [x] The copy tool has a production-target mode: `productionLoad.ts`.
- [x] Production Storage policy edits are applied (no global expiry, `json`/`webp`
      allowed).
- [ ] Decisions on the 83 "review" tables and the 8 production-only timetable
      tables (see README). Anything needed at runtime goes into the copy scope, and
      the load is repeated with `--reset` before step 6.
- [ ] Aiven MySQL: time zone tables loaded
      (`SELECT CONVERT_TZ(NOW(),'+00:00','Europe/Belgrade')` is not NULL), an
      application user without DDL rights for runtime, a separate migration user.
- [ ] Aiven Valkey: `maxmemory_policy=noeviction`, `frequent_snapshots` on
      (`apps/api/ops/vps/VALKEY-CONFIG.md`).
- [ ] Rotate the `avnadmin` MySQL password (shared in a chat on 2026-10-21).

## Freeze and drain (PostgreSQL side)

1. Keep the web notice in place; keep the Vercel crons/GitHub schedules that write
   disabled.
2. Pending write-behind data: checked 2026-10-21 (read-only SCAN/SCARD on
   production Valkey after the notice went up): no pending attendance or quiz
   entries. With production blocked nothing new can be buffered.
3. Before the switch, flush the API's own cache namespace (production
   `CACHE_PREFIX`) so no PostgreSQL-era ids are served from cache.

## Load and verify (MySQL side)

4. [x] Runtime migrations applied to `defaultdb` (7 migrations, 122 tables).
5. [x] Read-only source snapshot loaded with `productionLoad.ts
   --assign-students-to 1:1`: 19 tables match row by row, formulas match,
   source unchanged. Report: `_local/reports/lms-mysql-production-load-20261021.json`.
6. Point the API's production env at MySQL (`DB_HOST`, `DB_PORT`, `DB_USER`,
   `DB_PASSWORD`, `DB_NAME=defaultdb`, `DB_SSL=true`, `DB_SSL_CA` = Aiven project
   CA), keep `STORAGE_SERVICE_URL`/secret, deploy `main`.
7. Smoke: sign-in per role, one QR scan end to end (row in MySQL within seconds),
   open/save a document (object in R2, pointer in MySQL), score sheet formulas,
   retention dry run (`POST /retention/run?dryRun=1`), document GC dry run.
8. Lift the web notice: restore the real entry as `index.html`, then drop
   `app.html`, the `mysql-local` app-entry plugin/`dist-app` build in
   `apps/web/vite.config.ts` and the `build:app`/`audit:bundle:app`/`audit:login:app`
   CI steps (back to `audit:bundle`/`audit:login`). Re-enable the safety-net crons.

## Rollback

- **Before step 8** (no user writes on MySQL yet): redeploy the last PostgreSQL
  build with its old env. PostgreSQL was only read, so it is intact.
- **After step 8**: there is no automatic rollback. Writes accepted on MySQL are
  not in PostgreSQL; returning without a reviewed reconciliation loses them. Prefer
  fixing forward.
- PostgreSQL stays read-only and untouched until the owner retires it. The private
  pre-MySQL Git bundle is in `_local/backups/`.
