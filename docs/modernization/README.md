# Tapiz modernization — phased execution record

Baseline: `dev` at `5d18e20988cf9773d1f3f8b62ef81a7c3af9a8f5` (use `git rev-parse 5d18e2098` for the authoritative full hash). Analysis date: 2026-10-20, Europe/Belgrade.

This work targets a **local rehearsal**, not a production cutover. The API now runs only on MySQL 8.4 (see `CURRENT-PROGRESS.md` at the repo root for the live status). The default web entrypoint is still the production migration notice; `npm run dev:local --workspace=apps/web` serves the real LMS against the local stack. No production DDL, writes, deployments or DNS operations are authorized or performed, with one explicit exception: on 2026-10-21 the user authorized two production Tapiz Storage policy edits (remove the global 365-day `expire_after_days` rule; add `json`/`webp` to the global file-type allowlist), applied in one checked transaction. Android source and generated SDK must remain unchanged. Significant finished steps are committed and pushed to `dev` only; do not merge `main` under the older workspace convention.

## Decisions and safeguards

- The user subsequently authorized use of the supplied source credentials for SELECT-only work. These are a privileged role, **not** a restricted migration role. Startup options enforce `default_transaction_read_only=on`; catalog/data reads use `REPEATABLE READ READ ONLY`, one connection, verified TLS, five-second statements and bounded snapshots. Privileged credentials require an explicit CLI override; the default rejects them. This exception does not authorize any source mutation.
- Copy institution-linked licenses and their minimum `supersedes_license_id` ancestor chain, explicitly approved after the first copy correctly stopped on that FK. Do not import unrelated licenses, invoices or audit history. Fail on any remaining unresolved retained FK.
- `plan_definitions` was added to the copy scope on 2026-10-21 at the user's request (all rows): without it every feature-gated route answers 403 after cutover.
- Existing Tapiz Storage keeps a separate, initially empty **local PostgreSQL** metadata database. LMS data targets MySQL. New objects use local MinIO through the existing Storage service. This split was explicitly approved by the user.
- Fresh local JWT/refresh/cron/storage secrets are required before application startup. Live refresh tokens, OAuth grants, pending cache entries and third-party integration settings are not implicitly copied. Local outbound traffic must be blocked independently of blank endpoint settings.
- Production data, private reports, dumps and credentials remain outside Git; no row values go to agents or AI review. Only schema metadata and aggregate statistics are reported.

## Phase 0 findings

The generated [schema inventory](schema-inventory.json) covers every declared/exported Drizzle table, column, composite primary key, enum/array, index, unique/check constraint and FK. It classifies 126 tables: **19 migrate** (18 originally, plus `plan_definitions` since 2026-10-21), **24 excluded**, **83 awaiting a decision**. The license selector is restricted to institution references and the approved minimum FK ancestor chain. Unknown tables default to review, never implicit transfer.

Production's `public` and `billing` catalogs contain **134** tables. The eight production-only tables are `room_availability`, `student_groups`, `teacher_availability`, `timetable_change_requests`, `timetable_entries`, `timetable_entry_instructors`, `timetable_version_history`, `timetable_versions`. These require separate inventory/decisions; recurring timetable rules must not be silently discarded with held-class history. No production-only columns were found in the 18 core tables. Production has constraints/FKs absent from Drizzle, including the conditional student index guard and user→institution FKs; the rehearsal schema must account for them.

Academic years are stored on subjects and score sheets; there is no separate academic-year table. `score_rows.studentId` has no declared FK and can be null or unmatched: migrate every row, preserving names/index text and transfer metadata. The initial source currently has zero unlinked/unmatched score rows, but the tool must support them.

Aggregate source snapshot (metadata audit; not proof of successful copying):

| Entity | Count |
|---|---:|
| Universities / faculties / departments / chairs / study programs | 1 each |
| Students / assistants / faculty managers / super admins | 289 / 6 / 1 / 1 |
| Institution-linked licenses / WebAuthn credentials | 1 / 0 |
| Subjects / enrollments / assistant assignments | 3 / 405 / 8 |
| Score sheets / columns / rows / cells | 3 / 28 / 382 / 1,106 |
| Nonempty formula columns | 9 |
| Missing cell parents / duplicate cell pairs / cross-sheet cells | 0 / 0 / 0 |

Counts can change while production runs. Every actual copy must take its own consistent snapshot and verify against that snapshot, not these historical counts.

## Dependency/removal matrix

| Area | Dependencies and implementation boundary |
|---|---|
| MySQL | 40 schema modules, 126 tables, `Infrastructure/db/index.ts`, repositories/raw SQL, shutdown/idle pool handling, seed/migration tools, local deployment config. Port using native Drizzle MySQL types and reviewed migrations. See [query conversion inventory](postgres-porting.md). |
| Gradebooks | Subjects, assistants, students, all four current tables. Quiz/practical/team grade-sync points to score columns but historical quizzes are not necessary once current cell values are retained. Compare formula evaluation per row, plus both existing API and web evaluators; do not recompute away imported cell values. |
| `apiContract` | Remove lifecycle UI/admin business operations. Retain contract-first routing, OpenAPI and public `GET /integrations/v1/meta/changelog`: its route/schema currently import lifecycle service/types. Decouple this public compatibility surface before deletion. **Done (migration `0001_remove_retired_modules`):** the admin UI, `/api-contract-versions`, `/api-key-subscriptions`, the lifecycle service rules and the TS SDK `api-lifecycle` facade are gone. The public changelog now reads `api_contract_versions` / `api_contract_changes` through a read-only `ApiContractService.changelog()` (response shape unchanged, covered by `tests/integrationChangelog.test.ts`); `api_change_subscriptions` was dropped. Nothing writes the two kept tables any more, so changelog entries must be seeded by SQL. |
| `resourceBooking` | Remove its API/DI/repository/schema, web pages/routes/navigation/translations and TS SDK together after dependency review. No retained domain business calls found. All 26 contracts are Android-targeted; generated `ResourceBookingApi.kt` exists, although neither Android app has callsites. Android SDK remains untouched; document retired endpoint compatibility and check external consumers before removing contracts. **Done (migration `0001_remove_retired_modules`):** API, DI, repositories, schema, web, i18n and the TS SDK facade were removed and the five tables dropped. The OpenAPI document no longer has the 26 operations; the Android generated `ResourceBookingApi` is intentionally untouched. `RESOURCE_BOOKING_CONFLICT` and `RESOURCE_NOT_FOUND` error codes stay because the academic/release calendars reuse them. |
| Ably | No active source/config references found; no speculative removal. |
| Integrations | Keep `apiKey`, `apiUsage`, `webhook`, `sisSync`, `integration`. API-key middleware calls usage metering. Webhook outbox and SIS jobs are real surfaces even without a web facade. Local workers must never reach production tenants. Future official grades need authorization, confirmation, audit and idempotency. |
| Sessions / attendance | Current unique key lacks an occurrence date; reopening on another day can reuse the same row. Add explicit occurrence identity/date separately from recurring schedule. QR and manual paths must resolve that same occurrence; preserve personal QR and session QR authentication distinctions. |
| Pending attendance | Existing atomic Lua dedup, shared scan buffer, DB fallback, batched flush and external cron must be retained. Pending TTL is 72h; AOF alone does not solve expiry. Add durable accepted-scan state or verified DB fallback before acknowledging durable attendance. Show pending health and outages explicitly. |
| Approvals | Existing single-student auth and faculty-manager flows need one authorized, faculty-scoped, audited bulk implementation and explicit selected IDs. Add trusted-source rules only; no unconditional registration approval. |
| Documents / materials | Existing Storage v2 is the data-plane boundary. Move new document JSON to objects with MySQL metadata, optimistic version checks, autosave, staged object promotion and orphan cleanup. No old files copied. Storage has its own approved local PG catalog. |
| Retained modules | `courseDesign`, `coursePreview`, `courseHealth`, flashcards/forms/todos/decks/exams/syllabus, billing/plans/licenses/OAuth/mailbox and academic administration remain. Keeping a module does not authorize importing its historical rows. Weekly syllabus remains linked to subjects/materials/schedule. |

Repository scans establish in-repo callers, not all deployed/external integrations. No production API logs, tenant integrations or Android installations have been altered or exhaustively audited.

## Implementation order and gates

1. **Foundation:** schema/source inventory, security report, rollback record, isolated local services, TS-only generation and Android unchanged guard. The metadata audit and local services are verified; provider backup recovery and external API consumers remain open checks.
2. **Selective rehearsal tools:** compile reviewed core MySQL DDL; require an empty, positively identified local target; stream approved rows from one read-only snapshot; preserve IDs and all columns; verify exact row content and evaluated formulas. Keep this distinct from the full runtime schema. Do not claim Phase 1 from a successful data copy.
3. **Full MySQL runtime:** port all retained schema/repositories/raw SQL, preserve API shapes, billing locking/numbering and security semantics. Versioned migrations replace production `push`. Keep PostgreSQL tooling until all checks pass. Validate synthetic MySQL tests before using copied data.
4. **Storage + occurrence identity + approval:** these may proceed independently behind the established interfaces. Complete their focused tests and UI/SDK wiring; resolve compatibility before removing endpoints.
5. **Cleanup:** decouple public integration changelog; remove authorized domains and confirmed stale dependencies. Regenerate OpenAPI + TS SDK only, inspect web routes/translations, preserve Android artifacts and test endpoint compatibility.
6. **Whole-system rehearsal:** auth/roles/institutions/enrollments; real imported formula parity; new quizzes/docs/materials; concurrent QR duplicates/retries/flush/recovery; consistent manual roster; bulk approval; integrations/billing/licenses/OAuth; TS SDK and web builds.
7. **Production proposal only:** separately approved write freeze, flush pending state, final source snapshot, verification, traffic switch and rollback window. Do not execute from this local task.

## Existing security findings

A fully local Gitleaks history scan with 100% redaction found 77 candidates, including false-positive-looking code/translations. Higher priority locations include historical `apps/api/.env`, `apps/api/.env.prod`, and `apps/android/keystore.properties`; no values are included here. Review and rotate/revoke confirmed credentials with their service owners. The Git history was not rewritten. API/web `.env` files have been removed from tracking while their local copies remain; Android files were not changed.

A helper diagnostic also accidentally exposed part of the supplied secret document in tool output. No value is reproduced here; the affected credential needs rotation. No production credential rotation was performed automatically.

## Backup and rollback

A private pre-change Git bundle was created outside the repository and verified by restoring a bare repository; restored `dev` matches the baseline. It includes historical secrets, so it is a private recovery artifact. This is a **code backup**, not a full production database backup.

The existing PostgreSQL [backup/restore runbook](../../apps/api/ops/vps/BACKUP-RESTORE-RUNBOOK.md) is a historical full-PG/VPS plan. Its broad `pg_dump` and production cutover commands are **not** authorized for this selective local task. Production and its old storage remain untouched; provider backup availability and restore testing are not verified by a SELECT-only role.

For local failures: stop only the named local project; retain volumes and diagnostics; restore code from the reviewed commit/bundle or a separate checkout, never reset unrelated work. Resetting a rehearsal target must verify Docker project/container/database markers and must never involve the source connection. A failed copy is not a successful migration; retain source-of-truth PostgreSQL unchanged and rerun only into a fresh verified local target.

Production rollback needs a separately reviewed decision about writes accepted after cutover: returning traffic to the old DB without reconciliation would lose those new writes. Before the traffic switch, rollback is simply to keep the old deployment serving the unchanged PostgreSQL. No automatic rollback or source deletion is implemented here.

## Commands

Run from `tapiz-lms`:

```sh
node ops/local-mysql/init-env.mjs
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml up -d
npx tsx apps/api/scripts/modernization/schemaInventory.ts --output /tmp/tapiz-schema-metadata.json
npx tsx apps/api/scripts/modernization/sourcePreflight.ts --env /absolute/private/source.env
npx tsx apps/api/scripts/modernization/sourceAudit.ts --env /absolute/private/source.env --output /absolute/private/new-audit.json
node --test scripts/tests/androidScope.test.mjs
npm run check:android-unchanged -- --base 5d18e2098
npm run generate:contracts:ts:check
```

For the specifically authorized existing privileged source credentials, append `--allow-privileged-readonly` to the two source metadata commands. Do not store passwords on the command line. Source env keys are `SOURCE_PG_HOST`, `SOURCE_PG_PORT`, `SOURCE_PG_USER`, `SOURCE_PG_PASSWORD`, `SOURCE_PG_DATABASE`, `SOURCE_PG_EXPECTED_DATABASE`, `SOURCE_PG_EXPECTED_USER`, optional `SOURCE_PG_CA_FILE`; mode must be `0600`. The scripts never load the application `.env`.

The [local infrastructure README](../../ops/local-mysql/README.md) describes current limitations: A fixed-destination Nginx gateway publishes loopback ports while DB/application networks remain internal; the API/web/Storage application wiring is not complete. Do not yet treat these commands as a runnable MySQL LMS or a completed cutover.
