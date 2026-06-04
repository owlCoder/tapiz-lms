# tapiz-rest-api Rules

TypeScript Hono REST API with Clean Architecture running on **Vercel Serverless**.

## Structure

- `src/Presentation`: Hono routes, middleware, OpenAPI, request schemas.
- `src/Domain`: DTOs, models, ports, repository/service interfaces, domain utils.
- `src/Application`: service implementations and orchestration.
- `src/Infrastructure`: db, repositories, cache, config, logging, DI, external adapters.

## Rules

- Route validates `params`, `query`, and `body` with Zod, then calls service.
- Route must not contain business logic, SQL/ORM details, or complex branching.
- Service owns authorization, ownership, plan limits, state transitions, and orchestration.
- Repository owns persistence and must not know HTTP/status/response details.
- Keep DTO, schema, service interface, implementation, repository, and route aligned.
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
