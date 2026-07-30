# tapiz-lms / apps/api Rules

TypeScript Hono REST API with Clean Architecture running on **Vercel Serverless**. Part of the `tapiz-lms` monorepo (not the legacy `tapiz-rest-api` repo) — see workspace root [`../../../CLAUDE.md`](../../../CLAUDE.md) and [`MAP.md`](MAP.md) for navigation.

## Structure

- `src/Presentation`: Hono routes (thin factories calling `mountContractRouter`), `contracts/` (RouteContract pattern — all 40 domains migrated), middleware, OpenAPI, request schemas.
- `src/Domain`: DTOs, models, ports, repository/service interfaces, domain utils.
- `src/Application`: service implementations and orchestration.
- `src/Infrastructure`: db, repositories, cache, config, logging, DI, external adapters.

## RouteContract pattern (the only pattern for new routes; all domains are migrated — see `MAP.md` for per-domain quirks and exceptions)

A domain's routing + OpenAPI doc come from **one** declarative source: a contract manifest, not a hand-written route file plus a hand-maintained OpenAPI doc.

- Define each endpoint with `defineContract()` (`Presentation/contracts/defineContract.ts`): `operationId`, `method`, `path`, `security`, `requiredFeatures`, `clientTargets` (`x-tapiz-clients`, e.g. `["typescript", "android"]`), `request`/`responses` as Zod schemas.
- Group a domain's contracts into a manifest and call `mountContractRouter()` (`Presentation/contracts/mountContractRouter.ts`) from inside that domain's existing `createXyzRouter()` factory (e.g. `createAuthRouter()`, `createInstitutionRouter()`, `createNewsRouter()`) — DI keeps wiring the same factory it always did; only the factory's body changes from manual `r.get/post(...)` calls to `mountContractRouter(r, manifest, handlers)`. Do not register the same route both ways.
- Route handlers must send success responses through `respond(c, contract, status, payload)` (`Presentation/contracts/respond.ts`), not a raw `c.json(...)` — `respond()` validates the payload against the contract's response schema and rejects (500) a shape that doesn't match, in production as well as dev/test. A raw `c.json()` bypasses that check entirely.
- `Presentation/openapi/buildOpenApiDocument.ts` builds the OpenAPI 3.0 doc by reading **only** the `MANIFESTS` array of contract manifests. **Invariant: this file and everything it imports must never import the DB, `app.ts`, or any Infrastructure/DI code.** OpenAPI generation must work standalone (`npm run generate:openapi` from repo root) with no live server/DB needed.
- `clientTargets`/`x-tapiz-clients` is how Android gets a trimmed SDK: `packages/sdk/generator/scripts/filterAndroidSpec.ts` keeps only operations tagged `"android"` (plus their transitively-referenced schemas) before Kotlin codegen. If you add a contract that the Android app should NOT see, omit `"android"` from `clientTargets`.
- Migrate one domain at a time: write the contract file(s) + manifest, replace manual registrations inside the existing router factory with `mountContractRouter(r, manifest, handlers)`, regenerate OpenAPI + both SDKs, diff the generated SDK against the existing hand-written SDK resource/oracle before trusting it.

## Legacy route pattern (remaining exceptions only)

No legacy route surface remains except `auth`'s `authTotpRoutes.ts` (TOTP/QR sub-router) and a handful of deliberate non-contract registrations documented in `MAP.md`: CRON-secret-authenticated routes (`attendance`/`knowledge` `/flush`), the shadowed `system` `healthFull` route, and multipart upload routes (request-side `formData()` doesn't fit the contract's Zod `body` shape). `respond()`'s binary descriptor now accepts a per-request `{ body, contentType?, contentDisposition?, contentLength?, cacheControl? }` payload (see `respond.ts`'s `BinaryResponsePayload`), so binary/file *downloads* (e.g. material's public attachment download, `billingPdf`) are contract-first like everything else. If you touch one of these:

- Route validates `params`, `query`, and `body` with Zod, then calls service.
- Route must not contain business logic, SQL/ORM details, or complex branching.
- OpenAPI for these routes is hand-maintained / not generated — do not assume `buildOpenApiDocument.ts` covers them.

## Rules (both patterns)

- Service owns authorization, ownership, plan limits, state transitions, and orchestration.
- Repository owns persistence and must not know HTTP/status/response details.
- Keep DTO, schema, service interface, implementation, repository, and route/contract aligned.
- Do not return raw database rows when DTO mapping exists or public API expects DTO.
- Keep DI modular: add new repositories/services to the matching `src/Infrastructure/di/repositories/build*.ts` or `src/Infrastructure/di/services/build*.ts` domain module instead of expanding one giant wiring file.
- When introducing a new domain area, create a new DI builder module for it rather than appending unrelated wiring into an existing catch-all block.
- Prefer named repository methods over duplicated query logic.
- For bulk operations, prefer bulk repository/service methods and clear transaction behavior.
- No `any` for request payloads. Use `z.infer<typeof schema>` or named DTO.
- Do not change status codes or response shape without checking UI consumers.
- **A subject is identified by `(code, academic_year, smer)`, never by its name.** The code repeats every academic year (a new row per year is correct) and one subject can run on several smer values. Enforced by `uq_subjects_code_year_smer` and `findByCodeYearSmer`. Renaming a subject is always allowed.
- **Documents and decks are subject-wide.** Every assistant on a subject gets `edit` on all of its documents and decks; an explicit share row is what *narrows* that (a deliberate `view` share wins). See `documentAccessPolicy`/`deckAccessPolicy` — the listing side must agree with the access check, or items become invisible yet reachable.

## Vercel Serverless Constraints

This API runs as Vercel Serverless Functions. Every decision about async work, state, and resources must account for the following:

**Lifecycle**
- Each request runs in an isolated function invocation. There is no persistent in-memory state between requests — module-level variables may survive within a warm instance but must never be relied on.
- The function is frozen immediately after the response is sent. Any work that must complete (DB writes, external calls) must be `await`-ed before `return`/`c.json(...)`. Fire-and-forget after the response is not guaranteed to run.
- Fire-and-forget is acceptable only when launched *before* the response and the consequence of it not completing is non-critical (e.g. best-effort expiration, threshold-based cache flush). Document why it is safe in a comment.

**Database connections**
- Aiven free tier: max 20 connections. Each warm Vercel instance holds one `pg` Pool with `max: 1`. Under concurrent load, instances compete for connections.
- Do not add extra DB queries to hot paths (scan, quiz start, login). Prefer Valkey cache reads.
- Use `connectionTimeoutMillis` and `query_timeout` — already configured. Do not remove them.
- Do not use transactions spanning multiple round-trips on hot paths; they hold connections longer.

**Valkey / Redis cache**
- Valkey (single-node) is the primary tool for reducing DB pressure under concurrent load.
- Cache quiz questions, session scan data, enrollment sets, and other read-heavy data that changes infrequently.
- Use `MGET`/`MSET`/pipelines instead of N individual `GET`/`SET` calls in loops.
- `invalidatePattern` uses `SCAN` (O(N) over all keys) — use only on cold/admin paths, never on hot paths.
- Lua scripts (`eval`) are used for atomic hot-path operations (scan dedup). Preserve atomicity; do not split Lua logic into multiple round-trips.

**Rate limiting**
- Do NOT implement rate limiting anywhere — not on login, not on any endpoint, not by IP and not by user. On university WiFi hundreds of students share the same public IP, so IP-based limiting is meaningless and harmful (blocks legitimate users), and user-based limiting adds complexity without protecting the shared-IP scenario.
- If a future task asks for rate limiting, push back and reference this rule instead of adding it.

**Background work**
- There is no persistent background worker. Interval-based workers (`setInterval`) may run on warm instances but will not run on cold starts or after the instance is recycled.
- Scheduled/periodic work (flush, cleanup) must be driven by an external cron (GitHub Actions or pg_cron), not `setInterval` alone.
- The attendance flush worker (`startAttendanceFlushWorker`) is a best-effort optimization on warm instances; the external cron is the authoritative flush trigger.

## Data retention

Retention policy lives in [`RETENTION.md`](RETENTION.md) — read it before touching `attendances`, `attendance_summaries`, `notifications`, `activity_logs`, `audit_logs`, or `content_drafts`. Key facts: raw attendance rows exist only for the current + previous academic year (older years live in `attendance_summaries` per student+subject); notifications/activity logs/audit logs purge at 12 months. Grades/scoresheets/knowledge/forms/documents are **never** purged. The job is `POST /retention/run` (CRON_SECRET, `?dryRun=1` supported), implemented in `Application/services/maintenance/RetentionService.ts` with batched deletes.

## Migrations / prod schema state

`sql/migrations/` is applied by hand, so production can sit behind the Drizzle schema between batches. See [`sql/migrations/README.md`](sql/migrations/README.md) for the per-file record. As of **2026-07-30** the whole pending batch is applied (one transaction, row counts compared before/after, JSON backup taken first), so the only remaining difference from the Drizzle schema is the 13 deferred timetable tables.

**Prod can carry constraints the Drizzle schema never declared.** `subjects_name_code_year_unique` lived there for months with no schema counterpart; adding a replacement index does not retire it. Diff `pg_indexes` against the schema when changing a uniqueness rule, and note that a UNIQUE *constraint* needs `ALTER TABLE ... DROP CONSTRAINT` — `DROP INDEX` is refused.

- **Timetable / rooms / resource booking (13 tables — `rooms`, `room_equipment`, `room_availability`, `resources`, `resource_bookings`, `resource_booking_equipment`, `student_groups`, `teacher_availability`, `timetable_versions`, `timetable_entries`, `timetable_entry_instructors`, `timetable_change_requests`, `timetable_version_history`) are intentionally NOT in production.** The feature is disabled in the UI; `sql/migrations/2026-07-26_timetable_deferred.sql` stays unapplied until it ships. This is a decision, not a missing step — do not "fix" it by running the migration. The file is additive and `IF NOT EXISTS` throughout, so it is safe to run when the feature is actually ready.
- **`attendance_summaries` was missing from prod; fixed 2026-07-28** via `sql/migrations/2026-07-28_attendance_summaries.sql`. Its DDL had lived only in `RETENTION.md` ("DDL for environments") and the `CREATE TABLE` had been skipped while the rest of that block was applied. The migration file is now the canonical source — `RETENTION.md`'s copy documents the retention design, it is not the thing you run.
- **Dev (`pg-tapiz-dev-…`) is a separate Aiven instance kept in sync via `drizzle-kit push`, so it matches the Drizzle schema and prod does not.** Dev having a table is never evidence prod should — verify against prod directly.
- The `billing` schema (`invoices`, `invoice_lines`, `invoice_number_seq`) is **not** in `public` — prod has three schemas: `public`, `billing`, `cron`. Any schema-drift check that scans only `table_schema = 'public'` will report those three as missing; they exist.

## Tenancy (Phase-0 sharding seam — conventions, not infrastructure)

Decided 2026-07-16 (analysis in `_local/reference/campus-sharding-analysis.md`). There is ONE shared database today and no plan to shard by default; a physically separate DB is a potential future Campus-plan feature. To keep that path cheap:

- `authenticate` puts a `TenantContext` (`universityId`/`facultyId` from JWT claims) on the request: `c.get("tenant")` (`Infrastructure/tenancy/tenantContext.ts`).
- **New** repositories/services obtain their DB handle via `getDb(tenant)` (`Infrastructure/db/index.ts`) instead of importing `db` directly. It returns the shared `db` today — it is a seam, not a router. Existing repositories are NOT being migrated retroactively; convert opportunistically when touching one.
- **Control-plane domains** (would stay central under any sharding): identity/auth users, `oauth`, `license`, `plan`, `billing`, `admin`/institution registry, `news`, `maintenance`/`system`. **Tenant domains** (would follow a tenant's DB): `subjects`, `sessions`, `attendance`, `grades/scoresheet`, `knowledge`, `materials`, `posts`, `forms`, `documents`, `officeHours`, `todos`, `notifications`, `activityLog`. Do not add new SQL that JOINs across this boundary — go through a service call instead, so the boundary stays severable.

Checks:

```bash
npm run typecheck
npm run build
```
