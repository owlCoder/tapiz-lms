# tapiz-lms / apps/android — Map

> Per-app navigation map. Read this before exploring. See [`CLAUDE.md`](CLAUDE.md) for rules.
> Native Kotlin/Compose student + assistant client. Package `rs.tapizlms.app`.

## Structure

- `app/src/main/java/rs/tapizlms/app/`
  - `core/` — `Outcome`, `TtlCache`, `DateFormat`, `AttachmentDownloader`, Hilt DI.
  - `data/model/` — kotlinx.serialization DTOs, the **only** contract-coupled layer (tolerant: `ignoreUnknownKeys`, optional fields, defaults).
  - `data/remote/` — hand-written `TapizApi` (Retrofit) + `AuthInterceptor`. Still the oracle every repo calls; the generated `:sdk-android` module is wired as a Gradle dependency but not yet called from here.
  - `data/repository/` — one repo per domain, `TtlCache`-backed, returns `Outcome<T>`.
  - `ui/<feature>/` — `auth`, `home`, `subjects`, `attendance`, `scores`, `quiz`, `news`, `notifications`, `profile`, `settings`, `search`, `assistant` (assistant-only screens), `gating` (feature gating/UpsellSheet), `components` (design-system primitives), `navigation` (Routes, `MainScaffold` dispatcher), `theme` (`TapizColors`/`AppColors`).
- `docs/` (+ `docs/archive/`) — `ROADMAP.md`, `PROJECT_MEMORY.md`, etc.
- `gradle/` + `gradle/wrapper/` — this app's own Gradle wrapper.
- `play-store-assets/`

## `:sdk-android` dependency (new)

`settings.gradle.kts` now `include(":app", ":sdk-android")`, with `:sdk-android`'s `projectDir` pointed at `../../packages/sdk/android` (a real `com.android.library` module wrapping the generated Kotlin SDK — see `packages/sdk/android/MAP.md`). `app/build.gradle.kts` depends on it (`implementation(project(":sdk-android"))`). This is wired and builds clean (`:sdk-android:compileDebugKotlin` and `:app:compileDebugKotlin` both succeed), but **no app code calls it yet** — `data/remote/TapizApi.kt` remains the hand-written oracle for all current screens. Treat `:sdk-android` as available infrastructure for new contract-covered endpoints (currently only `auth`/`institution` on the backend), not yet a required migration target for existing repos.

## Where to look (manual — keep terse)

| Task | Start here |
|---|---|
| Add/change a screen | `ui/<feature>/<Feature>ViewModel.kt` + `<Feature>Screen.kt`; route → ViewModel → Repository → `TapizApi`, screens never call the API directly |
| Add/change an API call (current oracle) | `data/remote/TapizApi.kt` + matching `data/model/` DTO; wrap in `apiCall { }` in the repository |
| Use the generated SDK instead | `:sdk-android` module (`packages/sdk/android/MAP.md`) — only covers backend domains migrated to RouteContract (`auth`, `institution` so far) |
| Feature gating / entitlements | `ui/gating/` (`LocalEntitlements`, `LockableNavRow`, `UpsellSheet`), `EntitlementsRepository` |
| Design language (Soft/iOS, not glassmorphism) | `ui/components/` (`GlassCard`, `GradientBackground`, etc.) + `CLAUDE.md` "Design language" section |
| Build/run gotchas (Windows) | `CLAUDE.md` "Build & run" section — `local.properties` forward slashes, `unset ANDROID_HOME` |
