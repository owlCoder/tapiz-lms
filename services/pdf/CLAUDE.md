# Hono Utility Service Rules — PDF

Small TypeScript Hono service. Every generating route has auth, chosen by its
caller:

- **Browser-called exports** (`apps/web`) are mounted through `mountExport` in
  `src/app.ts` with the roles the LMS UI offers them to (`src/middleware/lmsAuth.ts`,
  LMS user token). `x-api-secret` is also accepted there. A student's transcript
  takes the student name from the token, never from the body.
- **Server-to-server routes** (invoice, timetable, room-occupancy,
  academic-calendar) check `x-api-secret` inline and accept no user token.
- `PDF_AUTH_MODE=report` only logs rejections of browser routes; it is for the
  rollout and must not stay set.

When adding a route, mount it one of these two ways and add it to
`src/auth.test.ts`, which fails on an unlisted POST route.

- Keep routes thin: parse/validate request, call service/generator/helper, return response.
- Validate external input with Zod where schemas exist; add route-local schema if input is unsafe and missing validation.
- Keep generators/helpers (`src/generators/`, `src/helpers/pdf/`) focused and named by output/use case.
- No `any` for request payloads.
- Do not change request/response contract without checking callers in `tapiz-lms/apps/api` (invoice route) and `tapiz-lms/apps/web` (browser-called exports).
- Do not expose technical error details to users.
- Prefer small targeted edits over broad rewrites.

Checks:

```bash
npm run typecheck
npm test
npm run build
```
