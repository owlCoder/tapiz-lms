# tapiz-lms / apps/api Rules

TypeScript Hono REST API with Clean Architecture running on **Vercel Serverless**. Part of the `tapiz-lms` monorepo (not the legacy `tapiz-rest-api` repo) — see root [`../../CLAUDE.md`](../../CLAUDE.md) if present, and [`MAP.md`](MAP.md) for navigation.

## Structure

- `src/Presentation`: Hono routes (thin factories calling `mountContractRouter`), `contracts/` (RouteContract pattern — all 28 domains migrated), middleware, OpenAPI, request schemas.
- `src/Domain`: DTOs, models, ports, repository/service interfaces, domain utils.
- `src/Application`: service implementations and orchestration.
- `src/Infrastructure`: db, repositories, cache, config, logging, DI, external adapters.

## RouteContract pattern (the only pattern for new routes; all 28 domains are migrated — see `MAP.md` for per-domain quirks and exceptions)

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

Checks:

```bash
npm run typecheck
npm run build
```
