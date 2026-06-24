# RouteContract migration plan

> Tracks which `apps/api` domains are on the RouteContract pattern (`Presentation/contracts/`) vs
> the legacy hand-written route pattern. See `MAP.md` for the pattern description and `CLAUDE.md`
> for the migration recipe. Update this table when a domain moves.

## Status

| Domain | Status | Notes |
|---|---|---|
| `auth` | ✅ Migrated (Phase 0) | Pilot domain. TOTP/QR sub-routes (`authTotpRoutes.ts`) not yet migrated. |
| `institution` | ✅ Migrated (Phase 0) | Pilot domain. |
| `news` | ✅ Migrated (Phase 1) | 5 routes: `newsListPublic` (typescript+android), `newsListAll`/`newsCreate`/`newsUpdate`/`newsDelete` (typescript only, `super_admin`). TS SDK (`newsService.ts`) and Android (`NewsRepository.kt`) both consume the generated client; `TapizApi.publicNews()` removed. |
| `notification` | ✅ Migrated (Phase 2) | 5 routes: `notificationList`/`notificationUnreadCount`/`notificationMarkAllRead`/`notificationMarkOneRead` (typescript+android), `notificationSend` (typescript only, `assistant` role + `requiredFeatures: ["notifications"]` — first contract using the feature gate). TS SDK (`notificationService.ts`) and Android (`NotificationRepository.kt`) both consume the generated client; `TapizApi`'s 4 hand-written notification methods removed. |
| `plan` | ✅ Migrated (Phase 3) | 1 route: `planCatalog` (`GET /plans/catalog`, public, typescript+android). Migration uncovered a real bug: Android's hand-written `TapizApi.planCatalog()` called `plan/catalog` (singular — wrong), while the canonical mount is `/plans` (`app.ts`) + router path `/catalog`, confirmed against `app.ts`, the TS SDK (already using the correct `/plans/catalog`), and Retrofit's relative-URL resolution rules. The 404 from the wrong path was silently absorbed by `EntitlementsRepository`'s offline fallback (`?? FALLBACK_PLAN_CATALOG`), masking the defect from users. Fixed by routing Android through the generated `:sdk-android` `PlanApi` instead of preserving the broken path; `planService.getPlanCatalog()` facade signature unchanged (`Promise<PlanCatalog>`); `TapizApi.planCatalog()` removed. |
| `todo` | ✅ Migrated (Phase 4) | 4 routes: `todoList` (`GET /todos/`), `todoCreate` (`POST /todos/`), `todoUpdate` (`PATCH /todos/:id`), `todoDelete` (`DELETE /todos/:id`) — all `assistant`-only, `typescript` only (no real Android consumer found; only false-positive "Scores" substring matches). TS SDK (`todoService.ts`) delegates to the generated `TodosApi` client with **zero casts** (matches the `notificationService.ts` zero-cast idiom — `apps/web`'s `npm run typecheck/lint/build` confirm zero source changes needed, since web calls `.then(r => r.data)`/`.data` itself). Generator naming quirk (not a behavior bug): `todoDelete()`'s generated return type is `AxiosPromise<NewsDelete200Response>` instead of a `TodoDelete200Response`, because both response shapes are structurally `{ok: true}` and the generator dedupes identical shapes under the first-encountered model name. Pre-existing type-narrowness gap (not introduced by this migration, not a behavior change): the hand-written `TodoSummaryDto` (`packages/sdk/typescript/src/contracts/todos/models/TodoDto.ts`) only declares `{id, content, is_done, position, createdAt}`, while the real wire shape (and the new Zod contract schema) also includes `assistant_id` and `updatedAt` — web never read those two fields, so this has no runtime effect, but the SDK type does not yet reflect the full server response. |
| All other domains (23) | Not migrated | Legacy pattern: hand-written `Presentation/routes/<domain>/`, no generated OpenAPI coverage. Migrate one at a time per the `CLAUDE.md` recipe — do not big-bang. |

## Migration recipe (per domain)

1. Write `Presentation/contracts/<domain>/<domain>Contracts.ts` (+ `<domain>Responses.ts` for response Zod schemas) — one `defineContract()` per existing route, preserving method/path/security/status codes/response shape exactly.
2. Group into a `defineContractRouter()` manifest.
3. Inside the domain's existing `createXyzRouter()` factory, replace manual `r.get/post/...` registrations with `mountContractRouter(r, manifest, handlers)`. DI wiring (`container.ts`) does not change — same factory, same signature.
4. Route success responses through `respond(c, contract, status, payload)`, not raw `c.json(...)`.
5. Add the manifest to `MANIFESTS` in `Presentation/openapi/buildOpenApiDocument.ts`.
6. Add request/response, auth/role, and invalid-response regression tests (`apps/api/tests/<domain>Contracts.test.ts`).
7. `npm run generate:contracts` from repo root; verify the Android-filtered spec only contains operations tagged `"android"` in `clientTargets`.
8. Wire the TS SDK resource (`packages/sdk/typescript/src/resources/<domain>/`) to delegate to the generated client (`client/generatedApi.ts`), preserving its existing public method names/signatures.
9. If the domain has an Android consumer, wire it to the generated `:sdk-android` client on the **same** `Retrofit`/`OkHttpClient` instance (`NetworkModule.kt`) — do not introduce a second HTTP runtime. Map the generated (strict) wire DTO onto the app's existing (tolerant) domain model.
10. Only after the generated path is verified working end-to-end, remove the now-redundant hand-written method from the legacy `TapizApi.kt` (or equivalent).
11. Run the full acceptance sweep: API typecheck/build/test, `generate:contracts:check`, TS SDK typecheck/build/test, web typecheck/lint/build (expect zero source changes if the facade signature didn't change), Android `:sdk-android`+`:app` compile/test.
12. Update this table and `MAP.md`.
