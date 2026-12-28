# Hono Utility Service Rules — Storage

Hono + TypeScript + Drizzle + S3-compatible providers (bigger than the other
utility services — Postgres via Neon, own DB schema/migrations). Three separate
auth planes, each with its own middleware — do not conflate them:

- **`/api/v2/*`** (data plane: uploads/quota/files) — `apiKeyAuth`
  (`src/middleware/authMiddleware.ts`), shared `x-api-secret` with
  `tapiz-lms/apps/api`'s `HttpFileStorageService`. Server-to-server only.
- **`/api/admin/*`** — `adminAuthMiddleware` (`src/middleware/adminAuth.ts`),
  verifies the LMS Bearer JWT locally (HS256, shared secret
  `STORAGE_LMS_JWT_SECRET` = LMS API's `JWT_SECRET` — not JWKS, see that
  file's header comment for why). Requires `role=super_admin`. Has a dev-only
  bypass (`ADMIN_AUTH_DEV_BYPASS=true`) that refuses to activate when
  `NODE_ENV=production`.
- **`/internal/*`** — HMAC signature (AV scan callback) or `CRON_SECRET`
  header (`src/middleware/internalAuth.ts`), same pattern as LMS's own cron
  secret routes. Sourcemap upload/download/delete uses a separate
  `SOURCEMAP_UPLOAD_TOKEN` so a leak there can't touch the rest of `/internal/*`.

`src/db/client.ts` auto-detects Neon (prod, `neon.tech` in `DATABASE_URL`, HTTP
driver) vs local Postgres via Docker Compose (`drizzle-orm/node-postgres`, real
TCP) — same schema either way, no manual switch needed.

- Keep routes thin: parse/validate request, call service, return response.
- Validate external input with Zod where schemas exist; add route-local schema if input is unsafe and missing validation.
- No `any` for request payloads.
- Do not change request/response contract without checking the caller (`apps/api`'s `HttpFileStorageService` for v2, `apps/web` admin UI for `/api/admin/*`).
- Do not expose technical error details to users (especially `/api/v2/test-connection`-style provider errors).
- Prefer small targeted edits over broad rewrites.
- Provider credential secrets resolve at runtime via `{credentials_ref}_ACCESS_KEY_ID`/`_SECRET_ACCESS_KEY` env vars — provider rows (endpoint/bucket/region) live in the `storage_providers` DB table, not env.

Checks:

```bash
npm run typecheck
npm run build
```
