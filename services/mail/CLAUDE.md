# Hono Utility Service Rules — Mail

Small TypeScript Hono service. `apiKeyAuth` middleware guards all of `/api/mail/*`
(`x-api-secret` header, checked against `API_SECRET`/`MAIL_SERVICE_SECRET`) —
this service is server-to-server only, called from `tapiz-lms/apps/api`, never
from the browser.

- Keep routes thin: parse/validate request, call service/generator/helper, return response.
- Validate external input with Zod where schemas exist; add route-local schema if input is unsafe and missing validation.
- Keep templates (`src/core/templates/`) focused and named by email use case.
- No `any` for request payloads.
- Do not change request/response contract without checking the caller in `tapiz-lms/apps/api` (`MAIL_SERVICE_URL`).
- Do not expose technical error details to users.
- Prefer small targeted edits over broad rewrites.

Checks:

```bash
npm run typecheck
npm run build
```
