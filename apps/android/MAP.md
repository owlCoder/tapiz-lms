# tapiz-lms / apps/android — Map

> Per-app navigation map. Read this before exploring. See [`CLAUDE.md`](CLAUDE.md) for rules.
> Native Kotlin/Compose student + assistant client. Package `rs.tapizlabs.lms`.

## Structure

- `app/src/main/java/rs/tapizlabs/lms/`
  - `core/` — `Outcome`, `TtlCache`, `DateFormat`, `AttachmentDownloader`, Hilt DI.
  - `data/model/` — kotlinx.serialization DTOs, the **only** contract-coupled layer (tolerant: `ignoreUnknownKeys`, optional fields, defaults).
  - `data/remote/` — hand-written `TapizApi` (Retrofit) + `AuthInterceptor`. Now a small fallback surface (161 lines) for endpoints not yet migrated or not representable in the generated client: 2FA/TOTP, `licenseCurrentRaw` (raw-body workaround), `downloadAttachment`, the `knowledge` (quiz) domain, `renameDocument`, and student forms (`studentFormView`/`myFormResponse`/`submitFormAuth`). Most domains — auth profile, subjects, materials, attendance, scoresheets, institutions, posts, documents (except rename), forms-list, news, notifications, plan, license (except the raw fallback), officeHours, session (partial) — are migrated to the generated `:sdk-android` client; see repos like `NewsRepository`/`NotificationRepository`/`EntitlementsRepository`/`StudentRepository`/`AssistantAttendanceRepository`, which call `NewsApi`/`NotificationsApi`/`PlanApi`/`LicenseApi`/`SessionApi` (same `Retrofit`/`OkHttpClient` instance, see `NetworkModule.kt`). `AssistantApi.generateSession`/`invalidateSession` stay hand-written — their request bodies aren't representable in the generated Android client (see `:sdk-android` dependency section below). `student` domain (Phase 12) is RouteContract-migrated but `typescript`-only — no generated Android `StudentsApi` exists and no Android consumer is wired — `apps/android` had no pre-existing student-CRUD repository method to migrate.
  - `data/repository/` — one repo per domain, `TtlCache`-backed, returns `Outcome<T>`.
  - `ui/<feature>/` — `auth`, `home`, `subjects`, `attendance`, `scores`, `quiz`, `news`, `notifications`, `profile`, `settings`, `search`, `assistant` (assistant-only screens), `gating` (feature gating/UpsellSheet), `components` (design-system primitives), `navigation` (Routes, `MainScaffold` dispatcher), `theme` (`TapizColors`/`AppColors`).
- `docs/` (+ `docs/archive/`) — `PROJECT_MEMORY.md`, etc. (no `ROADMAP.md` on disk despite `CLAUDE.md` mentioning it.)
- `gradle/` + `gradle/wrapper/` — this app's own Gradle wrapper.
- `play-store-assets/`

## `:sdk-android` dependency

`settings.gradle.kts` `include(":app", ":sdk-android")`, with `:sdk-android`'s `projectDir` pointed at `../../packages/sdk/android` (a real `com.android.library` module wrapping the generated Kotlin SDK — see `packages/sdk/android/MAP.md`). `app/build.gradle.kts` depends on it (`implementation(project(":sdk-android"))`), provided via Hilt in `NetworkModule.kt` on the same `Retrofit` instance as `TapizApi`/`AssistantApi` (no second HTTP runtime). `NewsRepository` (`NewsApi.newsListPublic()`, Phase 1), `NotificationRepository` (`NotificationsApi.notificationList/notificationUnreadCount/notificationMarkAllRead/notificationMarkOneRead`, Phase 2 — `notificationSend` is assistant-only and not exposed to Android), `EntitlementsRepository` (`PlanApi.planCatalog()`, Phase 3 — replaced a hand-written `TapizApi.planCatalog()` that called the wrong path, `plan/catalog` instead of canonical `plans/catalog`; also `LicenseApi.licenseCurrent()`, Phase 10 — same bug shape, replaced a hand-written `TapizApi.licenseCurrent()` that called `license/current` instead of canonical `licenses/current`), `StudentRepository.sessions()` (`SessionApi.sessionStudent()`, Phase 13) and `AssistantAttendanceRepository.sessions()/activeSessions()/rotateSession()` (`SessionApi.sessionList()/sessionActive()/sessionRotate()`, Phase 13 — replaced the hand-written `AssistantApi.sessions()/activeSessions()/rotateSession()`, now removed) are the real consumers so far — see `apps/api/MIGRATIONPLAN.md`; `data/remote/TapizApi.kt` now only holds the handful of domains still unmigrated or excluded from Android codegen (see the `data/remote/` bullet above). Phase 13's `sessionGenerate`/`sessionInvalidate` are intentionally excluded from the Android-filtered spec (their request bodies are a legacy number-or-numeric-string union the Android codegen can't represent) — `AssistantAttendanceRepository.generateSession()/invalidateSession()` keep calling the hand-written `AssistantApi.generateSession()/invalidateSession()`.

## Where to look (manual — keep terse)

| Task | Start here |
|---|---|
| Add/change a screen | `ui/<feature>/<Feature>ViewModel.kt` + `<Feature>Screen.kt`; route → ViewModel → Repository → `TapizApi`, screens never call the API directly |
| Add/change an API call (unmigrated/fallback domain) | `data/remote/TapizApi.kt` + matching `data/model/` DTO; wrap in `apiCall { }` in the repository |
| Use the generated SDK instead | `:sdk-android` module (`packages/sdk/android/MAP.md`) — only covers backend domains migrated to RouteContract with an Android-tagged route (`auth`, `institution`, `news`, `notification`, `plan`, `officeHours`, `license`); see `NewsRepository.kt`/`NotificationRepository.kt`/`EntitlementsRepository.kt`/`OfficeHoursRepository.kt` for the consumption pattern |
| Feature gating / entitlements | `ui/gating/` (`LocalEntitlements`, `LockableNavRow`, `UpsellSheet`), `EntitlementsRepository` |
| Design language (Soft/iOS, not glassmorphism) | `ui/components/` (`GlassCard`, `GradientBackground`, etc.) + `CLAUDE.md` "Design language" section |
| Build/run gotchas (Windows) | `CLAUDE.md` "Build & run" section — `local.properties` forward slashes, `unset ANDROID_HOME` |

## Structure

<!-- AUTO:START -->
_Generated by `scripts/gen-map.mjs` — do not edit between the markers; run the script._

_No recognized source layout. Update scripts/gen-map.mjs._
<!-- AUTO:END -->
