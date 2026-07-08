# Hono Utility Service Rules — Mailbox

Small TypeScript Hono service. IMAP/SMTP webmail gateway for Tapiz LMS
("fetch-on-open" webmail, not a syncing/polling mail client — Vercel
serverless has no long-lived connections, so there is no IDLE/background sync).

- Keep routes thin: parse/validate request (Zod), call service, return response.
- Validate ALL external input with Zod — no `any` for request payloads.
- Do not change request/response contract without checking callers in
  `tapiz-lms/apps/api` and `tapiz-lms/apps/web` (added later by agent 3).
- Do not expose technical error details to users.
- Prefer small targeted edits over broad rewrites.

## Mailbox-specific rules

- **Credentials are encrypted at rest, not zero-knowledge.** `credentialsEnc`
  (AES-256-GCM, see `src/core/crypto.ts`) is decrypted server-side whenever
  the service needs to open an IMAP/SMTP connection. `MAILBOX_CRED_KEY` and
  the database are both required to read a plaintext password — keep them in
  separate trust boundaries where possible (e.g. key via a secrets
  manager/env, DB on its own host/credentials), since anyone with both can
  decrypt every stored mailbox password.
- **`messages` table is headers-only.** No body or attachment content is
  cached — `snippet` is a short preview only. Full bodies/attachments are
  always fetched live from IMAP on demand (agent 2's endpoints). Do not add
  columns for body/attachment storage without revisiting this decision.
- **`POST /accounts/test-connection` is rate-limited and must never leak
  provider error internals.** It performs a real IMAP login + SMTP verify
  against a third-party server, so it's a password-spraying vector — errors
  are mapped to `AUTH_FAILED` / `CONNECTION_FAILED` / `TIMEOUT` only, never
  raw exception text.
- **IMAP auth failures route accounts to `status: "reauth_needed"`**, never
  silent retries with stale credentials. `markReauthNeeded(accountId)` in
  `src/services/accountsService.ts` is the hook for agent 2's sync logic to
  call when a stored account's credentials stop working.
- **Credential deletion = hard delete, immediately.** `DELETE /accounts/:id`
  removes the row (cascading to `folders`/`messages` via FK) — no soft
  delete, no retention window.
- Provider presets (`src/core/providerPresets.ts`) are a static config array,
  not a DB table — keep it that way unless presets need to be user-editable.

Checks:

```bash
npm run typecheck
npm run build
```
