# tapiz-lms — Map

> Root navigation index for the `tapiz-lms` monorepo (npm workspaces). Open the per-app/package `MAP.md` linked below for detail — this file is just the index.

## Workspaces

| Workspace | Map | Role |
|---|---|---|
| `apps/api` | [`apps/api/MAP.md`](apps/api/MAP.md) | Hono REST API, Clean Architecture, Vercel Serverless. All 40 domains are on the contract-first RouteContract pattern (see below). |
| `apps/web` | [`apps/web/MAP.md`](apps/web/MAP.md) | React/Vite SPA, feature-based, all API calls via `@tapizlabs/sdk`. |
| `apps/android` | [`apps/android/MAP.md`](apps/android/MAP.md) | Kotlin/Compose native client (student + assistant roles). Most domains consume the generated `:sdk-android` Kotlin SDK; `TapizApi.kt` is a small (~160-line) fallback for the remaining unmigrated/excluded endpoints (2FA/TOTP, quiz domain, `licenseCurrentRaw`, `downloadAttachment`, `renameDocument`, student forms) and `AssistantApi` keeps `generateSession`/`invalidateSession` (see codegen gotchas below). |
| `apps/android-admin` | (no per-app MAP.md yet) | Separate Gradle root (own `settings.gradle.kts`, `rootProject.name = "Tapiz Admin"`) for the admin-facing Kotlin/Compose app, `rs.tapizlabs.lms.admin`. Includes `packages/sdk/android` as `:sdk-android`, same as `apps/android`. On Brand 2.0 "Ink & Ember" + the 8-skin system since 2026-07-12 (`AdminColors` generator + `ThemeStore` skin persistence). |
| `packages/sdk/typescript` | [`packages/sdk/typescript/MAP.md`](packages/sdk/typescript/MAP.md) | `@tapizlabs/sdk` — hand-written facade (`src/resources/`, what `apps/web` imports) over the generated client (`src/generated/`). Most facades delegate to generated APIs; a few methods stay on raw `apiClient` where documented (e.g. department/chair CRUD, `billingService`). |
| `packages/sdk/generator` | [`packages/sdk/generator/MAP.md`](packages/sdk/generator/MAP.md) | openapi-generator-cli scripts/configs driving both TS and Kotlin SDK codegen from `apps/api`'s OpenAPI doc. |
| `packages/sdk/android` | [`packages/sdk/android/MAP.md`](packages/sdk/android/MAP.md) | Real `com.android.library` Gradle module (`:sdk-android`, included from both Android apps' `settings.gradle.kts`) wrapping the generated Kotlin SDK sources. |

## RouteContract pattern (migration complete — all 40 domains)

One contract manifest per domain (`apps/api/src/Presentation/contracts/<domain>/`) drives both live Hono routing (`mountContractRouter`, called inside each domain's `createXyzRouter()` factory) and OpenAPI generation (`buildOpenApiDocument.ts`, manifest-only, zero DB coupling). Both SDKs are generated from that doc: TS via `typescript-axios`, Kotlin via `jvm-retrofit2`+`kotlinx_serialization`; `x-tapiz-clients` (`clientTargets` per contract) filters the Android spec — routes with no Android consumer are `typescript`-only. Response shapes are schema-validated at the contract boundary (`respond()`), and each domain has a `*Contracts.test.ts`. The CI drift gate is `npm run generate:contracts:check`.

**Deliberate non-contract exceptions** (the only route surface not on `mountContractRouter`):
* `auth/authTotpRoutes.ts` (TOTP/QR sub-router).
* CRON-secret routes (`attendance` `/flush`, `knowledge` `/flush`, license `/expire-due`, `retention` `/run`, `billing` usage-snapshot, `report` weekly-digest, `storage` quota-alerts) — `timingSafeEqual`-against-env-secret fits no `ContractSecurity` variant.
* Multipart-upload routes (post/material attachments, scoresheet bulk-grade preview, practical submissions) — manual `c.req.formData()`, legacy logic needs raw `File` pre-buffering. (Admin faculty-logo upload was instead switched to a base64 JSON body so it *could* be contracted.)
* Binary/stream routes needing per-request `Content-Disposition`/`Content-Length` (material public attachment download) — `respond()`'s binary descriptor only manages a static `Content-Type`. (`billingPdf` *is* contracted: static `application/pdf` works.)
* `healthFull` (`GET /` on the health router) is permanently shadowed by the public `app.get("/health")` alias registered earlier in `app.ts`; its contract exists but is excluded from the manifest/SDKs, with a test proving the alias wins.
* `oauthToken`/`oauthUserinfo` are contracted but keep fully manual auth/body parsing inside the handler (`security: none`) — RFC 6749 Basic-or-body-secret + JSON/form bodies, and opaque-bearer `verifyAccessToken()`, fit no `ContractSecurity` variant.

**Codegen gotchas (recur — check before adding contracts):**
* Never emit an unformatted OpenAPI `type: number` for map values — `z.record(z.string(), z.number())` maps to `java.math.BigDecimal` in Kotlin and crashes the `kotlinx.serialization` compiler plugin. Use `z.int()` (→ `kotlin.Int`).
* Legacy `z.union([number, numeric-string])` request bodies codegen to empty Kotlin placeholder classes that serialize to `{}` — keep such routes `typescript`-only (this is why `sessionGenerate`/`sessionInvalidate` stay on the hand-written `AssistantApi` on Android).
* After fixing a schema that already generated bad Kotlin, do a clean-wipe regen (`rm -rf` the generated output dir first) — incremental regen won't pick it up.
* When adding a 404/409 to a contract, diff the repository's `ErrCode` branches against the contract's declared response set — omitted real error branches have slipped through before.

## Generation pipeline (root scripts)

```bash
npm run generate:openapi          # apps/api: contracts -> apps/api/openapi/openapi.json
npm run generate:sdk:ts           # openapi.json -> packages/sdk/typescript/src/generated/
npm run generate:sdk:android      # openapi.json -> filtered (x-tapiz-clients) -> packages/sdk/android Kotlin
npm run generate:sdk              # both SDKs
npm run generate:contracts        # openapi + both SDKs
npm run generate:contracts:check  # generate:contracts, then fail on git diff OR any new untracked file under the generated dirs (CI drift gate)
```

## Where to look (manual — keep terse)

| Task | Start here |
|---|---|
| Add a new endpoint (contract-first, the only pattern for new routes) | `apps/api/src/Presentation/contracts/<domain>/` — see `apps/api/MAP.md` |
| Touch one of the documented non-contract exceptions | `apps/api/src/Presentation/routes/<domain>/` → service → repository → DI |
| New SDK method for consumers | `packages/sdk/typescript/src/resources/<domain>/` (hand-written, this is what `apps/web` imports) |
| Regenerate everything after an OpenAPI/contract change | `npm run generate:contracts` from this root, then diff generated output |
| Mail / webmail (IMAP/SMTP relay to `tapiz-services/mailbox`) | `apps/api/src/Presentation/contracts/mailbox/` (thin relay, 13 routes, `typescript`-only, ownership check in `Presentation/routes/mailbox/mailboxRoutes.ts` before any account-scoped call) → `packages/sdk/typescript/src/resources/mailbox/` → `apps/web/src/features/mail/` (route `/dashboard/mail`, student-only for now) |
| Android app | `apps/android/MAP.md` / `apps/android/CLAUDE.md` — most domains on `:sdk-android`; hand-written fallbacks listed in the workspace table above |

## Keep this current

If you move/rename/add a workspace, app, or package, update the table above by hand — this monorepo has no root `src/`, so it's excluded from `claude-mapper`'s auto-scan; `packages/sdk/*` sub-packages can still run `npx claude-mapper generate` individually if they have a real `src/` tree.
