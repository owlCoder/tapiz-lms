# tapiz-lms / packages/sdk/android — Map

> Per-package navigation map. Read this before exploring.
> A real `com.android.library` Gradle module (`:sdk-android`), included from
> `apps/android/settings.gradle.kts` and depended on by `apps/android/app`.
> Consumed so far by `NewsRepository` (news domain), `NotificationRepository` (notification domain), and `EntitlementsRepository` (plan + license domains) — see `apps/android/MAP.md`.
> The Android-filtered OpenAPI spec (`packages/sdk/generator/generated/openapi.android.json`, built by `filterAndroidSpec.ts` keeping only operations tagged `x-tapiz-clients: [..., "android"]`) currently yields 23 generated API files: `AdminApi.kt`, `AdminUserApi.kt`, `AttendanceApi.kt`, `AuditApi.kt`, `AuthApi.kt`, `BillingApi.kt`, `DocumentsApi.kt`, `FormsApi.kt`, `InstitutionsApi.kt`, `LicenseAdminApi.kt`, `LicenseApi.kt`, `MaterialsApi.kt`, `NewsApi.kt`, `NotificationsApi.kt`, `OfficeHoursApi.kt`, `PlanAdminApi.kt`, `PlanApi.kt`, `PostsApi.kt`, `ScoresheetApi.kt`, `SessionApi.kt`, `SubjectsApi.kt`, `SystemApi.kt`, `TodosApi.kt` — i.e. `oauth`/`system`/`billing` are generated here too (`AuthApi.kt`/`SystemApi.kt`/`BillingApi.kt`). The one domain still without a generated Android client is `student` (`StudentsApi` exists only in the TypeScript SDK).

## Structure

- `build.gradle.kts` — the library module's own build file. Hand-written, **not** generated. `namespace = "rs.tapizlms.sdk.generated"`, `minSdk 26`/`compileSdk 35`, Kotlin/Java 17. Sources are pulled from a single non-default `kotlin.setSrcDirs(...)` pointing at `src/main/kotlin/generated/src/main/kotlin` (the generator's own nested layout). Dependencies: kotlinx-coroutines, kotlinx-serialization-json, Retrofit + the kotlinx-serialization/scalars converters, OkHttp logging-interceptor — versions kept in sync with `apps/android/app/build.gradle.kts`'s existing stack.
- `src/main/kotlin/generated/` — **generated, never hand-edit**. Output of `packages/sdk/generator/scripts/generateAndroid.ts` (openapi-generator `kotlin`/`jvm-retrofit2` template against the Android-filtered OpenAPI spec). Overwritten on every regen.

## Generator output quirk (read before touching this package)

The `kotlin`/jvm-retrofit2 template emits a **full standalone Gradle project** (its own `build.gradle`, `settings.gradle`, `gradlew`/`gradlew.bat`, `gradle/wrapper/`, a Groovy `buildscript {}` with its own plugin classpath, a `maven-publish` block) plus a `src/test/kotlin` suite that depends on `kotlintest` (never installed here). None of that is compatible with being consumed as an AGP library module, so `generateAndroid.ts` deletes all of it (`build.gradle`, `settings.gradle`, `gradlew*`, `gradle/`, `build/`, `.gradle/`, `.kotlin/`, `src/test`) immediately after every regen — this package's own `build.gradle.kts` is the only build file that applies. If you ever see those files reappear under `src/main/kotlin/generated/`, the cleanup step in `generateAndroid.ts` regressed; don't try to exclude them via Gradle `sourceSets` DSL instead (AGP's default Kotlin source-set globbing does not reliably exclude a sibling `src/test` directory — deleting it from disk is the only fix that held).

## Where to look (manual — keep terse)

| Task | Start here |
|---|---|
| Regenerate the Kotlin SDK | from repo root: `npm run generate:sdk:android` (see `packages/sdk/generator/MAP.md`) |
| Check what's actually generated | `src/main/kotlin/generated/src/main/kotlin/` (after a regen) |
| Wire this module into the app | `apps/android/settings.gradle.kts` (`include(":sdk-android")` + `project(...).projectDir`), `apps/android/app/build.gradle.kts` (`implementation(project(":sdk-android"))`), provided via Hilt in `NetworkModule.kt` on the existing `Retrofit` instance — all already done |
| See a real consumer | `apps/android/.../data/repository/NewsRepository.kt` (`NewsApi.newsListPublic()`), `NotificationRepository.kt` (`NotificationsApi.notificationList/notificationUnreadCount/notificationMarkAllRead/notificationMarkOneRead` — `notificationSend` is `typescript`-only, not in this filtered spec), `EntitlementsRepository.kt` (`PlanApi.planCatalog()`, `LicenseApi.licenseCurrent()` — `licenseActivate` is `typescript`-only, not in this filtered spec), or `StudentRepository.kt`/`AssistantAttendanceRepository.kt` (`SessionApi.sessionStudent()/sessionList()/sessionActive()/sessionRotate()` — `sessionGenerate`/`sessionInvalidate`/`sessionDelete` are `typescript`-only, not in this filtered spec: the first two because their request bodies use a legacy number-or-numeric-string union that doesn't codegen to a usable Kotlin type — see `apps/api/MIGRATIONPLAN.md` Phase 13) — all unwrap `Response<T>` and map the strict generated DTO onto the app's tolerant model |
| Verify the module builds standalone | `unset ANDROID_HOME && ./gradlew :sdk-android:compileDebugKotlin --console=plain -q` (run from `apps/android/`) |
