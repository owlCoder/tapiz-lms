# Production cutover: PostgreSQL to Aiven MySQL

Status 2026-10-21: **done.** Production runs on MySQL; the web notice is lifted.
The owner decided that nothing beyond the 19 copied tables will be transferred.

## Preconditions

- [x] Aiven MySQL is LMS-only (other product databases backed up and dropped,
      `tapizmailbox` kept); Vercel keeps only the LMS projects (API, web, pdf,
      excel, mail, mailbox, storage). Sentinel telemetry env vars were removed from
      `tapiz-rest-api` and `tapiz`.
- [x] The copy tool has a production-target mode: `productionLoad.ts`.
- [x] Production Storage policy edits are applied (no global expiry, `json`/`webp`
      allowed).
- [x] Copy scope: final at 19 tables (owner, 2026-10-21); nothing else is transferred.
- [x] Aiven MySQL: time zone tables loaded (1,792 zones); runtime user `tapiz_app`
      with SELECT/INSERT/UPDATE/DELETE on `defaultdb` only (DDL refused); migrations
      run as `avnadmin`.
- [x] Aiven Valkey: `maxmemory_policy=noeviction` (checked). `frequent_snapshots`
      not verifiable from the client; AOF is off.
- [ ] Rotate the `avnadmin` MySQL password (shared in a chat on 2026-10-21).

## Freeze and drain (PostgreSQL side)

1. [x] The web notice stayed up until step 8. The GitHub schedules were never
   disabled; they run against the MySQL API now.
2. Pending write-behind data: checked 2026-10-21 (read-only SCAN/SCARD on
   production Valkey after the notice went up): no pending attendance or quiz
   entries. With production blocked nothing new can be buffered.
3. [x] Pending sets empty; all 118 keys under `tapiz:production` deleted right
   before the deploy.

## Load and verify (MySQL side)

4. [x] Runtime migrations applied to `defaultdb` (7 migrations, 122 tables).
5. [x] Read-only source snapshot loaded with `productionLoad.ts
   --assign-students-to 1:1`: 19 tables match row by row, formulas match,
   source unchanged. Report: `_local/reports/lms-mysql-production-load-20261021.json`.
6. [x] `tapiz-rest-api` Production env: `DB_HOST`/`DB_PORT`/`DB_USER=tapiz_app`/
   `DB_PASSWORD`/`DB_NAME=defaultdb`/`DB_SSL=true`/`DB_SSL_CA` (project CA).
   `main` fast-forwarded to `dev`; the push did not create a production deployment
   (same commit already built as Preview), so it was created through the Vercel API
   from `main`. `/api/health`: database and cache connected. Production env also
   got `INTEGRATION_HEALTH_TIMEOUT_MS=5000`: the mail service's `/api/ready` checks
   SMTP and takes ~1.6 s, so the 2 s default marked email unavailable on `/status`.
7. [x] Read-only smoke with production-signed tokens: assistant (subjects, score
   sheets incl. formulas, personalization, session lock), student (profile,
   enrolled subjects, points, agenda, license), faculty manager (students), super
   admin (universities), mailbox service, retention dry run. Not run, because they
   write: QR scan, document save (owner checks these).
8. [x] Web notice lifted: `app.html` became `index.html`; the app-entry plugin,
   `dist-app` build and `:app` scripts are gone; CI audits `dist/index.html` again.

## Rollback

- **Before step 8** (no user writes on MySQL yet): redeploy the last PostgreSQL
  build with its old env. PostgreSQL was only read, so it is intact.
- **After step 8**: there is no automatic rollback. Writes accepted on MySQL are
  not in PostgreSQL; returning without a reviewed reconciliation loses them. Prefer
  fixing forward.
- PostgreSQL stays read-only and untouched until the owner retires it. The private
  pre-MySQL Git bundle is in `_local/backups/`.
