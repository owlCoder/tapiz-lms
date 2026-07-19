# Hono Utility Service Rules — PDF

Small TypeScript Hono service. Auth is **mixed per-route**, not a blanket
middleware: most export routes are called directly from the browser (no auth);
`invoiceRoute.ts` is server-to-server (billing) and has its own inline
`x-api-secret` check. When adding a route, decide auth based on the actual
caller — don't assume the rest of the service's pattern applies.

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
npm run build
```
