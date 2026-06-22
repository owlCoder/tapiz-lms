# DESLOPPIFY — tapiz-rest-api cleanup backlog

> Desloppify scan, 2026-06-22. Scope: `tapiz-rest-api` only.
>
> **Overall:** this is a healthy codebase — zero `console.*`, zero `any` on payloads,
> `strict` + `noUnused*` on, modular DI builders, documented serverless tradeoffs,
> solid OAuth/PKCE. The slop is concentrated and shallow: an **incomplete i18n
> migration**, **password-policy duplication**, a few **Clean-Architecture layer
> leaks**, and two **swallowed-error security edges**. Nothing here is on fire.

Each item: **Where · Why · Fix · Safe now?**

---

## 1. Critical

### C1 — 2FA recovery-code consumption can silently fail (reusable code) 🔒
- **Where:** [TwoFactorService.ts:199-209](src/Application/services/auth/twofa/TwoFactorService.ts#L199-L209)
- **Why:** When a recovery code matches, the code is `splice`d out and the DB
  update that persists the shortened list is `.catch(() => {})`. If that write
  fails, the consumed recovery code **stays valid and replayable** — a real
  single-use-credential bypass. The auth path treats the verification as `"ok"`
  regardless of whether the invalidation persisted.
- **Fix:** Await the update without swallowing; if it fails, do **not** return
  `"ok"` (fail closed) or surface an error. At minimum log via `getAppLogger()`
  so a silent failure is visible.
- **Safe now?** Yes — small, localized, behavior-preserving on the happy path.

### C2 — Unguarded `JSON.parse` on Redis-stored auth payloads
- **Where:** [StudentAccountService.ts:187](src/Application/services/auth/account/StudentAccountService.ts#L187),
  [AssistantAccountService.ts:89](src/Application/services/auth/account/AssistantAccountService.ts#L89),
  [TotpSetupService.ts:65](src/Application/services/auth/twofa/TotpSetupService.ts#L65),
  [TotpSetupService.ts:79](src/Application/services/auth/twofa/TotpSetupService.ts#L79),
  [TwoFactorService.ts:194](src/Application/services/auth/twofa/TwoFactorService.ts#L194)
- **Why:** Password-reset / TOTP-setup flows `JSON.parse(raw)` on Valkey values
  with no `try`/`catch`. A corrupt or truncated cache entry throws raw, hits the
  global handler, and returns a generic 500 instead of a clean
  `INVALID_TOKEN`. (OAuth and the cache helpers already guard this correctly —
  see [OAuthService.ts:97-101](src/Application/services/oauth/OAuthService.ts#L97-L101)
  — so the pattern exists; these sites just missed it.)
- **Fix:** Wrap each parse and map a throw to the existing `INVALID_TOKEN` /
  `MessageCode` path, mirroring `consumeAuthorizationCode`.
- **Safe now?** Yes — pure hardening, no shape change.

### C3 — `DEFAULT_STUDENT_PASSWORD` defaults to empty string, exported, unused 🔒
- **Where:** [config.ts:39](src/shared/config.ts#L39)
- **Why:** Exported constant with **zero consumers** (dead), and the `?? ""`
  fallback means if it's ever wired in, an unset env silently yields an empty
  default password. Dead + a loaded foot-gun.
- **Fix:** Delete it. If a default-password feature is planned, reintroduce it
  with `getRequiredEnv` (no empty fallback) at the point of use.
- **Safe now?** Yes — nothing reads it; deletion is inert.

---

## 2. Medium cleanup

### M1 — i18n migration is half-done: 71 raw-string `sendError` calls
- **Where:** 71 sites across `src/Presentation` (e.g.
  [authRoutes.ts:63](src/Presentation/routes/auth/authRoutes.ts#L63),
  [authTotpRoutes.ts](src/Presentation/routes/auth/authTotpRoutes.ts),
  [activityLogRoutes.ts:28](src/Presentation/routes/activityLog/activityLogRoutes.ts#L28),
  [auditRoutes.ts:22](src/Presentation/routes/audit/auditRoutes.ts#L22))
- **Why:** Plan 07 introduced `MessageCode` + `StructuredError` so the UI can
  localize via `code`. `sendError`'s own doc-comment
  ([errorHandler.ts:41-48](src/Presentation/middleware/errorHandler.ts#L41-L48))
  calls raw strings the *backward-compat* path. These 71 hardcoded Serbian
  strings (`"Nepodržana uloga"`, `"Nije dodeljen fakultet"`…) are the migration
  backlog — they ship un-localizable, untyped, copy-pasted text.
- **Fix:** Replace each with an appropriate `MessageCode` via `ErrCode(...)`.
  Many collapse to a handful of shared codes (`UNSUPPORTED_ROLE`,
  `NO_FACULTY_ASSIGNED`, `INVALID_TOKEN`…). Do it **domain by domain**, not in
  one sweep.
- **Safe now?** Yes, but incrementally — `sendError` accepts both forms, so
  routes can be converted one at a time without breaking consumers. Verify each
  new code exists in all 5 locales.

### M2 — 83 hardcoded Serbian success messages inline in routes
- **Where:** 83 `c.json({ message: "…" })` success returns across
  `src/Presentation/routes` (e.g.
  [authRoutes.ts:44](src/Presentation/routes/auth/authRoutes.ts#L44),
  [authRoutes.ts:84](src/Presentation/routes/auth/authRoutes.ts#L84))
- **Why:** Errors are now coded/localizable but **success** strings are still
  inline Serbian — asymmetric and un-localizable. Duplicated phrasings
  (`"Lozinka je uspešno…"`, `"Podaci su uspešno ažurirani"`) drift over time.
- **Fix:** Mirror the error system with success `MessageCode`s, or (lighter)
  centralize the strings in one module so they're not copy-pasted. Lower
  priority than M1 — success messages are less consumed than error codes.
- **Safe now?** Yes, but **check UI first** — confirm the client even reads
  `message` on success (many flows toast their own text). If unused, the cheaper
  fix is to stop sending the string at all.

### M3 — Password policy (`length < 8`) duplicated 6× + schema inconsistency
- **Where:** service checks at
  [StudentAccountService.ts:40,104,182](src/Application/services/auth/account/StudentAccountService.ts#L40),
  [AssistantAccountService.ts:21,84](src/Application/services/auth/account/AssistantAccountService.ts#L21);
  Zod schemas at
  [authSchemas.ts:27,38,47](src/Presentation/schemas/auth/authSchemas.ts#L27),
  [adminSchemas.ts:10](src/Presentation/schemas/admin/adminSchemas.ts#L10),
  [facultyManagerSchemas.ts:30](src/Presentation/schemas/faculty-manager/facultyManagerSchemas.ts#L30)
- **Why:** The "≥8 chars" rule is hand-rolled in 6 service spots and 5 schemas.
  Inconsistent bounds: `authSchemas` enforces `.max(72)` (bcrypt's byte limit)
  but `adminSchemas`/`facultyManagerSchemas` use bare `.min(8)` — admins can set
  passwords that silently truncate under bcrypt. Service-layer checks duplicate
  the schema validation that already runs at the route.
- **Fix:** One shared `passwordSchema = z.string().min(8).max(72)` (and/or a
  `MIN_PASSWORD_LENGTH` constant) reused by every schema; drop the redundant
  service-layer `length < 8` guards where a validated schema already gates the
  input.
- **Safe now?** Yes — tightening `max(72)` on admin/faculty schemas is the only
  behavior change; it closes a silent-truncation bug rather than breaking
  callers.

### M4 — Silent fire-and-forget `.catch(() => {})` vs. logged `runInBackground`
- **Where:** raw silent: [QuizService.ts:30,40,51](src/Application/services/knowledge/QuizService.ts#L30),
  [QuizCrudService.ts:44-58](src/Application/services/knowledge/QuizCrudService.ts#L44),
  [MaterialService.ts:37-53](src/Application/services/material/MaterialService.ts#L37);
  good pattern: [backgroundTask.ts:12-17](src/Infrastructure/background/backgroundTask.ts#L12-L17)
- **Why:** Two competing idioms for "best-effort async." `runInBackground`
  logs failures and uses `waitUntil` (survives serverless freeze).
  The raw `.catch(() => {})` activity-log / notification / cache-invalidation
  sends are **silent** *and* not wrapped in `waitUntil`, so on Vercel they may
  not even run after the response (CLAUDE.md lifecycle rule). Activity-log /
  notification drops become invisible.
- **Fix:** Route best-effort post-response work through `runInBackground(label, …)`
  so it's logged and `waitUntil`-protected. Leave genuinely hot-path,
  pre-response dedup catches (attendance scan) as-is — those are documented and
  intentional.
- **Safe now?** Yes, per-call. Distinguish "must complete" (await it) from
  "best-effort" (`runInBackground`) as you go.

### M5 — Clean-Architecture layer leaks
- **Where:**
  - Application → Infrastructure/raw DB:
    [OAuthService.ts](src/Application/services/oauth/OAuthService.ts) (imports
    `db` + schema, runs Drizzle queries directly),
    [SessionSummaryEmailService.ts](src/Application/services/session/SessionSummaryEmailService.ts)
  - Domain → Infrastructure:
    [AuditDto.ts:1](src/Domain/dto/audit/AuditDto.ts#L1),
    [AuditLog.ts:1](src/Domain/models/AuditLog.ts#L1) import `AuditAction`
    from the DB schema.
- **Why:** CLAUDE.md: "Repository owns persistence"; Domain must not depend on
  Infrastructure. `OAuthService` does five raw table queries in the Application
  layer, and two Domain files import a type from the DB schema — both invert the
  dependency direction, making the Domain/Application layers no longer
  independently testable or swappable.
- **Fix:** OAuth: move `fetchProfile`/license-snapshot reads behind a repository
  port (`IOAuthProfileRepository`) wired through DI. Domain: define
  `AuditAction` as a Domain type and have the schema import *it*, not vice-versa.
- **Safe now?** OAuth extraction is a **medium refactor** — do it as its own
  task, not bundled. The Domain `AuditAction` flip is small and safe; do it
  anytime.

---

## 3. Nice-to-have polish

### P1 — `process.env` read directly in 15 files despite `shared/config.ts`
- **Where:** `process.env` in 15 files (e.g.
  [valkeyClient.ts](src/Infrastructure/cache/valkeyClient.ts),
  [licenseCache.ts](src/Infrastructure/cache/licenseCache.ts),
  [adminLicenseRoutes.ts](src/Presentation/routes/admin/adminLicenseRoutes.ts))
  while [config.ts](src/shared/config.ts) is the intended home.
- **Why:** Config sprawl — env keys, defaults, and validation are split between
  one typed module and ad-hoc reads, so there's no single place to see what the
  service requires to boot.
- **Fix:** Migrate scattered reads into `shared/config.ts` (with
  `getRequiredEnv`/`getIntEnv` validation) and import the constants.
- **Safe now?** Yes, incrementally; low value, do opportunistically.

### P2 — `app.ts` CORS/origin assembly inline in module scope
- **Where:** [app.ts:105-114](src/app.ts#L105-L114)
- **Why:** Origin parsing/merging logic sits inline at module load, mixed with
  route registration. Minor — works fine, just slightly noisy for a security-
  relevant config.
- **Fix:** Extract `resolveAllowedOrigins()` into `shared/config.ts` next to
  `CLIENT_URL`. Cosmetic.
- **Safe now?** Yes; trivial.

### P3 — Two stale auto-generated map facts
- **Where:** [MAP.md](MAP.md) "Where to look" table is still the placeholder
  (`_add task_ / _path_`).
- **Why:** Navigation aid never filled in; the AUTO block is fine.
- **Fix:** Add a few real "Task → start here" rows (auth, knowledge/quiz,
  billing, attendance scan).
- **Safe now?** Yes; docs only.

---

## Suggested order

1. **C1** (security, tiny) → **C2** (hardening, tiny) → **C3** (dead + foot-gun, tiny)
2. **M3** (password policy — closes truncation bug, removes dup)
3. **M5 Domain `AuditAction`** flip (small), then **M4** as you touch each service
4. **M1** i18n raw-string conversion, domain by domain
5. **M5 OAuth** repository extraction (dedicated task)
6. **M2**, then polish **P1–P3**
