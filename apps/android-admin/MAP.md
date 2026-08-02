# tapiz-lms / apps/android-admin — Map

Separate Kotlin/Compose admin application. It has its own Gradle root and
consumes the shared `packages/sdk/android` module as `:sdk-android`.

## Structure

- `app/src/main/java/rs/tapizlabs/lms/admin/core/` — DI, connectivity and shared utilities.
- `app/src/main/java/rs/tapizlabs/lms/admin/data/` — local state, DTOs, Retrofit and repositories.
- `app/src/main/java/rs/tapizlabs/lms/admin/ui/` — auth, dashboard, institutions, users, licenses, plans, billing, audit, maintenance, news, profile, navigation and theme.
- `app/build.gradle.kts` — application ID `rs.tapizlabs.lms.admin`, SDK 26–36 and dev API configuration.

## API and build

The app currently targets the dev REST API. The base URL is a `BuildConfig` value
in `app/build.gradle.kts`; switch it only as part of a release decision.

```bash
./gradlew :app:assembleDebug
./gradlew :app:installDebug
```

Use [`../../MAP.md`](../../MAP.md) for shared API contract/SDK generation rules.
