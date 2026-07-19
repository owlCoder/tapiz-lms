# Hono Utility Service Rules — Excel

Small TypeScript Hono service. Exports (score-sheets, forms, exam registrations)
called **directly from the browser** via `@tapizlabs/sdk/score-sheets`
(`excelService`), not proxied through `apps/api` — this is why it has no
`x-api-secret`/JWT auth (see `tapiz-services/CLAUDE.md` for the auth-is-per-route
rule). Don't add a shared-secret middleware here without first moving the call
path server-side.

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
npm run build
```
