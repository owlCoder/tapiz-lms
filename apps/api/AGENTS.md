# tapiz-lms / apps/api — Rules

TypeScript Hono REST API with Clean Architecture. Vercel Serverless is the primary
production runtime; the standalone Node server is the VPS standby, used when needed.
Part of the `tapiz-lms` monorepo (not the legacy `tapiz-rest-api` repo) — see
workspace root [`../../../CLAUDE.md`](../../../CLAUDE.md) and [`MAP.md`](MAP.md)
for navigation.

## Structure

- `src/presentation`: Hono routes (thin factories calling `mountContractRouter`), `contracts/` (53 contract-first domains, verified 2026-10-21), middleware, OpenAPI and request schemas.
- `src/Domain`: DTOs, models, ports, repository/service interfaces, domain utils.
- `src/Application`: service implementations and orchestration.
- `src/Infrastructure`: db, repositories, cache, config, logging, DI, external adapters.

## RouteContract pattern (the only pattern for new routes)

A domain's routing + OpenAPI doc come from **one** declarative source: a contract manifest, not a hand-written route file plus a hand-maintained OpenAPI doc.

- Define each endpoint with `defineContract()` (`presentation/contracts/defineContract.ts`): `operationId`, `method`, `path`, `security`, `requiredFeatures`, `clientTargets` (`x-tapiz-clients`, e.g. `["typescript", "android"]`), `request`/`responses` as Zod schemas.
- Group a domain's contracts into a manifest and call `mountContractRouter()` (`presentation/contracts/mountContractRouter.ts`) from inside that domain's existing `createXyzRouter()` factory (e.g. `createAuthRouter()`, `createInstitutionRouter()`, `createNewsRouter()`) — DI keeps wiring the same factory it always did; only the factory's body changes from manual `r.get/post(...)` calls to `mountContractRouter(r, manifest, handlers)`. Do not register the same route both ways.
- Route handlers must send success responses through `respond(c, contract, status, payload)` (`presentation/contracts/respond.ts`), not a raw `c.json(...)` — `respond()` validates the payload against the contract's response schema and rejects (500) a shape that doesn't match, in production as well as dev/test. A raw `c.json()` bypasses that check entirely.
- `presentation/openapi/buildOpenApiDocument.ts` builds the OpenAPI 3.0 doc by reading **only** the `MANIFESTS` array of contract manifests. **Invariant: this file and everything it imports must never import the DB, `app.ts`, or any Infrastructure/DI code.** OpenAPI generation must work standalone (`npm run generate:openapi` from repo root) with no live server/DB needed.
- `clientTargets`/`x-tapiz-clients` is how Android gets a trimmed SDK: `packages/sdk/generator/scripts/filterAndroidSpec.ts` keeps only operations tagged `"android"` (plus their transitively-referenced schemas) before Kotlin codegen. If you add a contract that the Android app should NOT see, omit `"android"` from `clientTargets`.
- Migrate one domain at a time: write the contract file(s) + manifest, replace manual registrations inside the existing router factory with `mountContractRouter(r, manifest, handlers)`, regenerate OpenAPI + both SDKs, diff the generated SDK against the existing hand-written SDK resource/oracle before trusting it.

## Legacy route pattern (remaining exceptions only)

The remaining non-contract registrations are deliberate: `authTotpRoutes.ts`, CRON-secret routes, multipart uploads, and the shadowed `system` `healthFull` route. Binary downloads are contract-first when their response headers are static; see `MAP.md` for the exact list. If you touch a legacy route:

- Route validates `params`, `query`, and `body` with Zod, then calls service.
- Route must not contain business logic, SQL/ORM details, or complex branching.
- Do not assume `buildOpenApiDocument.ts` covers it; verify the route's current contract/manifest and tests before changing it.

## Rules (both patterns)

- Service owns authorization, ownership, limits, state transitions, and orchestration.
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

## Runtime constraints

Production runs as Vercel Serverless. The VPS can take over when needed, so code
must remain valid in both entrypoints.

### Vercel compatibility

**Lifecycle**
- Each request runs in an isolated function invocation. There is no persistent in-memory state between requests — module-level variables may survive within a warm instance but must never be relied on.
- The function is frozen immediately after the response is sent. Any work that must complete (DB writes, external calls) must be `await`-ed before `return`/`c.json(...)`. Fire-and-forget after the response is not guaranteed to run.
- Fire-and-forget is acceptable only when launched *before* the response and the consequence of it not completing is non-critical (e.g. best-effort expiration). Work that must finish after the response goes through `runInBackground` (Vercel `waitUntil`). Document why it is safe in a comment.

**Database connections**
- Database: Aiven MySQL 8.4 through `mysql2` + `drizzle-orm/mysql2` (`Infrastructure/db/index.ts`). Each warm Vercel instance holds one pool with `DB_POOL_MAX=1` (default); instances compete for the provider's connection limit under load. Every pooled connection is pinned to `time_zone = '+00:00'`: DATETIME columns hold UTC instants.
- `api/index.ts` closes idle pooled connections before writing every response (`releaseIdleDbConnections`). A frozen Vercel instance otherwise keeps its connection for minutes, and a 100-scan burst exhausted the 20 slots this way. Do not remove it or replace it with `attachDatabasePool` without re-running `ops/vps/loadtest/k6-scan-burst.js`: the explicit close is what was verified under load. `runInBackground` does the same after a background task settles.
- Do not add extra DB queries to hot paths (scan, quiz start, login). Prefer Valkey cache reads.
- `connectTimeout` and the per-query `timeout` (`DB_QUERY_TIMEOUT_MS`, default 8 s) are already configured. Do not remove them.
- Do not use transactions spanning multiple round-trips on hot paths; they hold connections longer.

**Valkey / Redis cache**
- Valkey (single-node) is the primary tool for reducing DB pressure under concurrent load.
- Cache quiz questions, session scan data, enrollment sets, and other read-heavy data that changes infrequently.
- Use `MGET`/`MSET`/pipelines instead of N individual `GET`/`SET` calls in loops.
- `invalidatePattern` uses `SCAN` (O(N) over all keys) — use only on cold/admin paths, never on hot paths.
- Lua scripts (`eval`) are used for atomic hot-path operations (scan dedup). Preserve atomicity; do not split Lua logic into multiple round-trips.
- Read-cache coalescing is opt-in (`cacheWithFallback` / `getOrSet`, `coalesce: true`). Each fill owns a short Valkey lease; publishing is an atomic compare-and-write, so invalidated or expired fills cannot repopulate stale data. Invalidate these keys only through `invalidate`, `invalidateMany`, or `invalidatePattern`, which also remove fill leases. The in-process map contains pending work only and is never the source of truth. Existing cache TTLs remain authoritative.
- The Valkey client queues commands only while (re)connecting from a healthy state — first connect, and the reconnect after Aiven drops an idle connection (`valkey_timeout` 300s) — then fails fast once a connect attempt errors (`valkeyClient.ts`). Do not set `enableOfflineQueue: false` up front again: every command sent during a cold instance's TLS handshake was rejected, pushing the first burst of QR scans on each new instance onto the multi-query DB fallback.
- **Refresh sessions by role** (`SessionRefreshRole` in `Domain/types.ts`): students and assistants get a rotating refresh token on every sign-in (7 days, sliding). Staff get one only from the web app, which keeps it in the httpOnly `tapiz_refresh` cookie and may renew for 8 hours after signing in, or (`super_admin`) from the Android admin app (`x-tapiz-client: android-admin`). Do not widen this without the owner's decision.
- **Web sessions are cookie sessions** (`presentation/routes/auth/sessionCookie.ts`): a request with `X-Tapiz-Session: cookie` gets the refresh token as a cookie, never in the body, and a 1-hour access token marked `web` that cannot be renewed with the bearer alone. The Android apps send no such header and keep the body flow. The access token is never stored by the web app.
- `authenticate` must stay DB-free: session revocation is a Valkey marker (`sessionRevocationCache.ts`) published by every `RefreshTokenService` revoke path; the DB lookup is only the fallback. A new revoke path must call `markSessionFamilyRevoked`. "No marker" is trusted only while the trust key matches the revocation generation: a failed publish bumps the generation (every instance falls back to the DB), and `SessionRevocationReconciler` republishes markers from `refresh_tokens` and re-trusts the store (on demand when an instance finds it untrusted, and from the `session-revocation-reconcile` cron every 10 min). Never answer "not revoked" from Valkey without that check.
- QR rotation writes only the token (`updateQrToken`): the cached student session list does not contain it, so rotating must not invalidate that cache. `getSubjectSessionsCached` collapses concurrent cold loads per instance.

**Rate limiting**
- Do NOT implement rate limiting anywhere — not on login, not on any endpoint, not by IP and not by user. On university WiFi hundreds of students share the same public IP, so IP-based limiting is meaningless and harmful (blocks legitimate users), and user-based limiting adds complexity without protecting the shared-IP scenario.
- If a future task asks for rate limiting, push back and reference this rule instead of adding it.
- Not rate limiting, and must stay: `/auth/verify-2fa` only completes a challenge stored by a correct password, and each challenge allows 5 guesses before it is discarded (`TwoFactorService`). Without both, a 6-digit code with no attempt bound is brute-forceable from an email address alone.

**Background work**
- There is no persistent background worker. Interval-based workers (`setInterval`) may run on warm instances but will not run on cold starts or after the instance is recycled.
- Periodic work (cleanup, safety-net flushes) must be driven by an external cron (GitHub Actions or the VPS scheduler), not `setInterval` alone.
- Write-behind data (QR scans, quiz submissions) is committed by the request path itself: every buffered write calls `scheduleWriteBehindFlush` (`Infrastructure/cache/writeBehindFlush.ts`), which flushes ~2 s later through `runInBackground`/`waitUntil` with one owner per key. Do not go back to threshold- or cron-driven flushing: GitHub skips most scheduled runs (3 of 13 hourly slots on 2026-10-20) and small groups then sat in Valkey for hours. The in-process workers and the external crons are only a safety net.
- Buffered pending entries (attendance, quiz submissions) never get a TTL; a flush removes an entry only after MySQL committed it, and isolates rows whose parent was deleted instead of blocking the batch.

### Standalone VPS target

- Deployment assets and the cutover runbook live in `ops/vps/`. The baseline is
  one Node process with `DB_POOL_MAX=10`; do not add replicas or PM2 cluster mode
  without dividing the connection budget per process and measuring pool waiters.
- Valkey stays private on the Docker network; the database is the managed Aiven MySQL service over verified TLS. Valkey uses AOF and
  `noeviction`: attendance/quiz pending data and assistant-lock keys make it more
  than an expendable cache (required settings and how to verify
  them on Aiven or a VPS: `ops/vps/VALKEY-CONFIG.md`).
- On SIGTERM/SIGINT the server stops accepting requests, lets in-flight requests
  finish, stops/flushes workers, drains accepted background tasks, then closes
  MySQL and Valkey. Preserve this order.
- In-process attendance and quiz flush timers are reliable while the process is
  healthy. Keep authenticated external cron endpoints as a recovery path and for
  jobs that do not have an in-process scheduler.
- Serverless-motivated batching, bounded concurrency, atomic SQL and Lua scripts
  remain valid performance and correctness properties on a VPS. Do not expand
  fan-out or turn bounded requests into unbounded work merely because the hard
  60-second function ceiling is gone.
- A connection proxy is not part of the single-process baseline. Add one only after measured
  pool saturation or before introducing multiple API replicas.

## Data retention

Retention policy lives in [`RETENTION.md`](RETENTION.md) — read it before touching `attendances`, `attendance_summaries`, `notifications`, `activity_logs`, `audit_logs`, or `content_drafts`. Key facts: raw attendance rows exist only for the current + previous academic year (older years live in `attendance_summaries` per student+subject); notifications/activity logs/audit logs purge at 12 months. Grades/scoresheets/knowledge/forms/documents are **never** purged. The job is `POST /retention/run` (CRON_SECRET, `?dryRun=1` supported), implemented in `Application/services/maintenance/RetentionService.ts` with batched deletes. Document bodies live in Tapiz Storage (one object per saved version); `POST /retention/document-content-gc` removes unreferenced ones.

## Migrations / schema state

Production behaves as **TiDB** (since 2026-12); local development and CI run MySQL 8.4, so every statement must work on both (`utf8mb4_0900_bin`, case- and accent-sensitive like the old PostgreSQL text equality; DATETIME(6) in UTC). Drizzle schema files `src/Infrastructure/db/schema/*.ts` are the source of truth; **versioned migrations** in `drizzle/` are how schema reaches any shared database.

- Change the schema, then `npm run db:generate -- --name <change>` and review the generated SQL before committing it. Apply with `npm run db:migrate` (or Drizzle's `migrate()`); `__drizzle_migrations` records what ran.
- `npm run db:push` is refused unless `DRIZZLE_PUSH=true` **and** the target is the local stack (`drizzle.config.ts`). Never use push against a shared database.
- Production schema changes are a reviewed, separately approved step. No migration is destructive by default; a drop/rename needs an explicit decision and a data plan.
- MySQL specifics the repositories rely on: no `RETURNING` (use `insertAndReturn`/`updateAndReturn`/`deleteAndReturn` in `repositories/shared/mysqlWrites.ts`); no `ILIKE` (use `ilike` from `repositories/shared/mysqlSearch.ts`); raw `db.execute()` returns `[rows, fields]` (`mysqlRows`, `mysqlAffectedRows`) and DATETIME strings (`mysqlDate`); identifiers are unquoted or backticked, never PostgreSQL double quotes; conditional/partial uniques are generated guard columns.
- Production moved from PostgreSQL to this MySQL schema on 2026-10-21 (19 core tables copied and verified; the rest started empty). The old PostgreSQL database is no longer used by any code.
- Cleanup jobs run through `POST /retention/run` (see `RETENTION.md`). The former pg_cron jobs were removed with PostgreSQL; their stricter deletion windows were not reimplemented.

TiDB differences that have broken production: no `SKIP LOCKED`, no subquery inside `JOIN ... ON`, no `utf8mb4_0900_as_ci`, no literal expression defaults on JSON/TEXT columns (give the column a `$defaultFn` as well), `CHECK` constraints ignored unless `tidb_enable_check_constraint` was on at table creation. Rows without `ORDER BY` come back in no particular order, so order every list and end paginated sorts on a unique column. `npm run test:tidb` (Docker, `mysql` client, `redis-server`) runs the integration tests and every route against a throwaway TiDB; run it after changing SQL or the schema.

Checks for MySQL-specific behaviour: `TAPIZ_MYSQL_TEST=1` runs `tests/*.integration.test.ts` against the disposable `tapiz_runtime_test` database (CI starts one).

## Tenancy (Phase-0 sharding seam — conventions, not infrastructure)

Decided 2026-07-16 (analysis in `_local/reference/lms/campus-sharding-analysis.md`). There is ONE shared database today and no plan to shard by default; a physically separate DB is a potential future option. To keep that path cheap:

- `authenticate` puts a `TenantContext` (`universityId`/`facultyId` from JWT claims) on the request: `c.get("tenant")` (`Infrastructure/tenancy/tenantContext.ts`).
- **New** repositories/services obtain their DB handle via `getDb(tenant)` (`Infrastructure/db/index.ts`) instead of importing `db` directly. It returns the shared `db` today — it is a seam, not a router. Existing repositories are NOT being migrated retroactively; convert opportunistically when touching one.
- **Control-plane domains** (would stay central under any sharding): identity/auth users, `oauth`, `admin`/institution registry, `news`, `maintenance`/`system`. **Tenant domains** (would follow a tenant's DB): `subjects`, `sessions`, `attendance`, `grades/scoresheet`, `knowledge`, `materials`, `posts`, `forms`, `documents`, `officeHours`, `todos`, `notifications`, `activityLog`. Do not add new SQL that JOINs across this boundary — go through a service call instead, so the boundary stays severable.

Checks:

```bash
npm run typecheck
npm run build
```
