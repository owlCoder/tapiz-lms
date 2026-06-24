# tapiz-lms — Map

> Root navigation index for the `tapiz-lms` monorepo (npm workspaces). Open the per-app/package `MAP.md` linked below for detail — this file is just the index.

## Workspaces

| Workspace | Map | Role |
|---|---|---|
| `apps/api` | [`apps/api/MAP.md`](apps/api/MAP.md) | Hono REST API, Clean Architecture, Vercel Serverless. RouteContract migration (`auth`, `institution`, `news`) + 26 legacy domains — see `apps/api/MIGRATIONPLAN.md`. |
| `apps/web` | [`apps/web/MAP.md`](apps/web/MAP.md) | React/Vite SPA, feature-based, all API calls via `@tapizlabs/sdk`. |
| `apps/android` | [`apps/android/MAP.md`](apps/android/MAP.md) | Kotlin/Compose native client (student + assistant roles). Hand-written `TapizApi.kt` oracle; also depends on `:sdk-android` (generated Kotlin SDK), consumed by `NewsRepository` (news domain, Phase 1). |
| `packages/sdk/typescript` | [`packages/sdk/typescript/MAP.md`](packages/sdk/typescript/MAP.md) | `@tapizlabs/sdk` — hand-written oracle (`src/resources/`) + generated pilot SDK (`src/generated/`), the latter wired into the former for auth/institution/news contract-covered methods. |
| `packages/sdk/generator` | [`packages/sdk/generator/MAP.md`](packages/sdk/generator/MAP.md) | openapi-generator-cli scripts/configs driving both TS and Kotlin SDK codegen from `apps/api`'s OpenAPI doc. |
| `packages/sdk/android` | [`packages/sdk/android/MAP.md`](packages/sdk/android/MAP.md) | Real `com.android.library` Gradle module (`:sdk-android`, included from `apps/android/settings.gradle.kts`) wrapping the generated Kotlin SDK sources. |

## RouteContract migration (Phase 0 complete; Phase 1 complete — `news` migrated)

`auth`, `institution`, and `news` are on the new pattern: one contract manifest per domain drives both live Hono routing (`mountContractRouter`, called from inside each domain's existing `createXyzRouter()` factory) and OpenAPI generation (`buildOpenApiDocument.ts`, manifest-only, zero DB coupling). Both generated SDKs (TS via `typescript-axios`, Kotlin via `jvm-retrofit2`+`kotlinx_serialization`) are generated. Unlike the Phase 0 pilot (generated clients wired but not yet consumed), Phase 1 (`news`) proves real consumers end-to-end: `packages/sdk/typescript`'s `newsService.ts` delegates to the generated `NewsApi` client (public method names/signatures unchanged), and `apps/android`'s `NewsRepository.kt` consumes the generated `:sdk-android` `NewsApi` on the same `Retrofit`/`OkHttpClient` instance as the rest of the app (no second HTTP runtime) — the hand-written `TapizApi.publicNews()` has been removed. Response shapes are schema-validated at the contract boundary (`respond()`, discriminated unions where a response has multiple valid shapes, rejected with a 500 in production as well as dev/test) and covered by `apps/api/tests/authContracts.test.ts` + `apps/api/tests/institutionContracts.test.ts` + `apps/api/tests/newsContracts.test.ts` (request validation, success/error-envelope branches, role authorization, and regression tests proving an invalid/empty response body is rejected rather than sent as 200). The CI drift gate (`generate:contracts:check`) catches both modified and newly-created untracked generated files. Verified clean as of this pass: `apps/api` (typecheck, build, 79/79 tests), `packages/sdk/typescript` (typecheck, build, 5/5 tests), `apps/web` (typecheck, lint, zero source changes needed), and the Android Gradle build (`:sdk-android:compileDebugKotlin` + `:app:compileDebugKotlin`). See `apps/api/MIGRATIONPLAN.md` for per-domain status and the step-by-step recipe for the remaining 26 legacy domains — migrate one at a time, do not big-bang.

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
| Android app | `apps/android/MAP.md` / `apps/android/CLAUDE.md` — mostly on hand-written `TapizApi.kt`; `:sdk-android` (generated Kotlin SDK) is a Gradle dependency of `:app`, consumed so far only by `NewsRepository.kt` (news domain, Phase 1) |
| RouteContract migration status / recipe | `apps/api/MIGRATIONPLAN.md` |

## Keep this current

If you move/rename/add a workspace, app, or package, update the table above by hand — there is no `gen-all-maps.mjs` wired for this monorepo yet (the legacy `scripts/gen-map.mjs` from the ecosystem root works per-package if copied in, see `packages/sdk/generator/MAP.md`/`packages/sdk/typescript/MAP.md` for examples already wired with it).
