# Hono Utility Service Rules — Excel

Small TypeScript Hono service. Exports (score-sheets, forms, exam registrations)
are called **directly from the browser** by `apps/web` (`lib/exportApi.ts`), not
proxied through `apps/api`. Every route requires the signed-in staff user's LMS
token (`src/middleware/lmsAuth.ts`); never use a shared secret from the browser.
`EXCEL_AUTH_MODE=report` only logs rejections; it is for the rollout and must not
stay set. Mount new routes with `mountExport` in `src/app.ts`.

- Keep routes thin: parse/validate request, call service/generator/helper, return response.
- Validate external input with Zod where schemas exist; add route-local schema if input is unsafe and missing validation.
- Keep generators/templates/helpers focused and named by output/use case.
- No `any` for request payloads.
- Do not change request/response contract without checking callers in `tapiz-lms/apps/web` (this service has no `apps/api` proxy).
- Do not expose technical error details to users.
- Prefer small targeted edits over broad rewrites.

Checks:

```bash
npm run typecheck
npm test
npm run build
```
