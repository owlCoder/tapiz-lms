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

## Localization (5 locales: `sr`, `sr-Cyrl`, `en`, `hu`, `fr`)

Every template and its plaintext twin takes an `EmailLocale`. Rules:

- **Never hardcode user-facing copy in a template or route.** It goes in
  `src/core/i18n/messages.<locale>.ts`. Subject lines included — they are read before anything else.
- **`messages.sr.ts` is the contract.** `EmailMessages` is inferred from it (widened to base types),
  so adding a key there makes the other four fail to compile until they define it. Add it there first.
- **Routes resolve the locale, templates receive it.** Call `localeAndMessages(body.locale)` (or
  `resolveEmailLocale` in batch loops) at the edge; templates take an already-valid `EmailLocale`.
- **An invalid `locale` never returns 400** — it falls back to `sr`. The field is additive, and
  callers that omit it must keep working exactly as before.
- **Batch routes resolve per recipient**, falling back to the batch-level value, then to `sr`.
- **Dates, times, money and plurals go through `src/core/i18n/format.ts`**, never through a
  hand-rolled `Intl` call or a `count === 1 ? … : …`. Serbian has three plural categories, Hungarian
  marks none after a numeral; `Intl.PluralRules` knows this and hardcoding does not.
- **Do not translate user-generated content**: subject names, people's names, faculty/institution
  names, project names, free-text decision notes. Place them verbatim.
- Labels take `t.common.labelSeparator`, not a literal `": "` — French needs a space before the colon.

Checks:

```bash
npm run typecheck
npm run build
npm test
npm run gallery   # visual check across all 5 locales; writes gitignored .gallery/
```
