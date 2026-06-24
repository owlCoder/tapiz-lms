# tapiz-lms — Map

> Root navigation index for the `tapiz-lms` monorepo (npm workspaces). Open the per-app/package `MAP.md` linked below for detail — this file is just the index.

## Workspaces

| Workspace | Map | Role |
|---|---|---|
| `apps/api` | [`apps/api/MAP.md`](apps/api/MAP.md) | Hono REST API, Clean Architecture, Vercel Serverless. RouteContract migration (`auth`, `institution`, `news`, `notification`, `plan`, `todo`, `draft`, `activityLog` — 8 domains) + 21 legacy domains — see `apps/api/MIGRATIONPLAN.md`. |
| `apps/web` | [`apps/web/MAP.md`](apps/web/MAP.md) | React/Vite SPA, feature-based, all API calls via `@tapizlabs/sdk`. |
| `apps/android` | [`apps/android/MAP.md`](apps/android/MAP.md) | Kotlin/Compose native client (student + assistant roles). Hand-written `TapizApi.kt` oracle; also depends on `:sdk-android` (generated Kotlin SDK), consumed by `NewsRepository` (news domain, Phase 1), `NotificationRepository` (notification domain, Phase 2), and `EntitlementsRepository`/`PlanApi` (plan domain, Phase 3 — also fixed a real `plan/catalog` path bug). `todo`, `draft`, and `activityLog` (Phase 4–6) have no Android consumer; their contracts are `typescript`-only. |
| `packages/sdk/typescript` | [`packages/sdk/typescript/MAP.md`](packages/sdk/typescript/MAP.md) | `@tapizlabs/sdk` — hand-written oracle (`src/resources/`) + generated pilot SDK (`src/generated/`), the latter wired into the former for auth/institution/news/notification/plan/todo/draft/activityLog contract-covered methods. |
| `packages/sdk/generator` | [`packages/sdk/generator/MAP.md`](packages/sdk/generator/MAP.md) | openapi-generator-cli scripts/configs driving both TS and Kotlin SDK codegen from `apps/api`'s OpenAPI doc. |
| `packages/sdk/android` | [`packages/sdk/android/MAP.md`](packages/sdk/android/MAP.md) | Real `com.android.library` Gradle module (`:sdk-android`, included from `apps/android/settings.gradle.kts`) wrapping the generated Kotlin SDK sources. |

## RouteContract migration (Phase 0–6 complete — `auth`, `institution`, `news`, `notification`, `plan`, `todo`, `draft`, `activityLog`)

`auth`, `institution`, `news`, `notification`, `plan`, `todo`, `draft`, and `activityLog` (8 domains) are on the new pattern: one contract manifest per domain drives both live Hono routing (`mountContractRouter`, called from inside each domain's existing `createXyzRouter()` factory) and OpenAPI generation (`buildOpenApiDocument.ts`, manifest-only, zero DB coupling). Both generated SDKs (TS via `typescript-axios`, Kotlin via `jvm-retrofit2`+`kotlinx_serialization`) are generated. Phase 1 (`news`) proved real consumers end-to-end; Phase 2 (`notification`) repeats that proof and adds the first **feature-gated** contract: `notificationSend` (assistant-only) requires `requiredFeatures: ["notifications"]`, enforced by `requireFeature()` middleware reading `planDefinitionService` off Hono context. Phase 3 (`plan`, 1 route — public `planCatalog`) uncovered and fixed a real Android bug: the hand-written `TapizApi.planCatalog()` called the wrong path (`plan/catalog` instead of `/plans/catalog`), silently masked by `EntitlementsRepository`'s offline fallback; Android now consumes the generated `PlanApi`. Phase 4 (`todo`, 4 routes, `typescript`-only — no Android consumer), Phase 5 (`draft`, 4 routes, `typescript`-only — no Android consumer), and Phase 6 (`activityLog`, 2 routes, `typescript`-only — no Android consumer) all preserve existing `apps/web` SDK facade signatures (`todoService.ts`, `draftService.ts`, `activityLogService.ts`) with zero web source changes beyond Phase 6's own dead-code removal (see below). `packages/sdk/typescript`'s `notificationService.ts`/`todoService.ts`/`draftService.ts`/`activityLogService.ts` delegate to the generated client (public method names/signatures unchanged, raw `AxiosResponse` preserved since existing `apps/web` consumers unwrap `.data` themselves), and `apps/android`'s `NotificationRepository.kt`/`EntitlementsRepository.kt` consume the generated `:sdk-android` client on the same `Retrofit`/`OkHttpClient` instance as the rest of the app (no second HTTP runtime) — the corresponding hand-written `TapizApi` methods have been removed. The Android-filtered spec correctly excludes `typescript`-only operations (`notificationSend`, all of `todo`/`draft`/`activityLog`), verified by absence-greps on the generated Kotlin API files. Phase 6 also removed confirmed dead code uncovered during the migration audit: the backend never implemented a `GET /activity-log/subject/:id` route (only mentioned in a commit message, never built — `IActivityLogService` only ever declared `getByAssistant`/`getByFaculty`), yet the SDK (`activityLogService.getBySubject`) and a web hook (`useSubjectActivity`) existed for it with zero call sites anywhere in `apps/web`; both were deleted rather than migrated. One generation-pipeline gotcha surfaced and was fixed: an unformatted `z.record(z.string(), z.number())` field emits OpenAPI `type: number` with no format, which the Kotlin generator maps to `java.math.BigDecimal` — with no contextual serializer registered, this crashes the `kotlinx.serialization` compiler plugin at compile time. Fixed by using `z.int()` instead, which emits `type: integer` and maps cleanly to `kotlin.Int`; any future domain with a `Record<string, number>`-shaped wire field should do the same up front. Response shapes are schema-validated at the contract boundary (`respond()`, discriminated unions where a response has multiple valid shapes, rejected with a 500 in production as well as dev/test) and covered by `apps/api/tests/authContracts.test.ts` + `institutionContracts.test.ts` + `newsContracts.test.ts` + `notificationContracts.test.ts` + `planContracts.test.ts` + `todoContracts.test.ts` + `draftContracts.test.ts` + `activityLogContracts.test.ts` (request validation, success/error-envelope branches, role/feature authorization, and regression tests proving an invalid/empty response body is rejected rather than sent as 200). The CI drift gate (`generate:contracts:check`) catches both modified and newly-created untracked generated files. Verified clean as of this pass: `apps/api` (typecheck, build, 146/146 tests), `packages/sdk/typescript` (typecheck, build, 5/5 tests), `apps/web` (typecheck, lint, build, audit:cycles, audit:locales), and the Android Gradle build (`:sdk-android:compileDebugKotlin` + `:app:compileDebugKotlin` + `:app:testDebugUnitTest`). See `apps/api/MIGRATIONPLAN.md` for per-domain status and the step-by-step recipe for the remaining 21 legacy domains — migrate one at a time, do not big-bang.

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
| Add a new endpoint, contract-first | `apps/api/src/Presentation/contracts/<domain>/` — see `apps/api/MAP.md` |
| Add a new endpoint, legacy pattern (most domains, for now) | `apps/api/src/Presentation/routes/<domain>/` → service → repository → DI |
| New SDK method for consumers | `packages/sdk/typescript/src/resources/<domain>/` (hand-written, this is what `apps/web` imports) |
| Regenerate everything after an OpenAPI/contract change | `npm run generate:contracts` from this root, then diff generated output against the oracle SDKs |
| Android app | `apps/android/MAP.md` / `apps/android/CLAUDE.md` — mostly on hand-written `TapizApi.kt`; `:sdk-android` (generated Kotlin SDK) is a Gradle dependency of `:app`, consumed so far by `NewsRepository.kt` (news domain, Phase 1), `NotificationRepository.kt` (notification domain, Phase 2), and `EntitlementsRepository.kt` (plan domain, Phase 3) — `todo`/`draft`/`activityLog` (Phase 4–6) have no Android consumer |
| RouteContract migration status / recipe | `apps/api/MIGRATIONPLAN.md` |

## Keep this current

If you move/rename/add a workspace, app, or package, update the table above by hand — there is no `gen-all-maps.mjs` wired for this monorepo yet (the legacy `scripts/gen-map.mjs` from the ecosystem root works per-package if copied in, see `packages/sdk/generator/MAP.md`/`packages/sdk/typescript/MAP.md` for examples already wired with it).
