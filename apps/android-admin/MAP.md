# tapiz-lms / apps/android-admin — Map

Separate Kotlin/Compose admin application. It has its own Gradle root and
consumes the shared `packages/sdk/android` module as `:sdk-android`.

## Structure

- `app/src/main/java/rs/tapizlabs/lms/admin/core/` — DI, connectivity and shared utilities.
- `app/src/main/java/rs/tapizlabs/lms/admin/data/` — local state, DTOs, Retrofit and repositories.
- `app/src/main/java/rs/tapizlabs/lms/admin/ui/` — auth, dashboard, institutions, users, licenses, plans, billing, audit, maintenance, news, profile, navigation and theme.
- `app/build.gradle.kts` — application ID `rs.tapizlabs.lms.admin`, SDK 26–36 and production API configuration.

## API and build

Debug and release default to `https://tapiz-api-prod.vercel.app/api/`. The base URL
is a `BuildConfig` value in `app/build.gradle.kts`; use `-PapiBaseUrl=...` for a local API.

```bash
./gradlew :app:assembleDebug
./gradlew :app:installDebug
```

Build requirements (both `apps/android` and `apps/android-admin`):
- Gradle 8.13 and Kotlin 2.0 cannot run on JDK 25. `gradle/gradle-daemon-jvm.properties` pins the build daemon to JDK 21, which Gradle finds among installed JDKs (on this Mac: Temurin 21 in `~/Library/Java/JavaVirtualMachines`). The system default can stay JDK 25.
- `local.properties` (gitignored) must contain `sdk.dir=$HOME/Library/Android/sdk`.

Session: every request sends `x-tapiz-client: android-admin` (`AuthInterceptor`), so login/2FA return a rotating refresh token. `SessionAuthenticator` renews the 8-hour access token on a 401 through `SessionRefresher` (separate OkHttp client, serialized); a refused refresh signs out, a network failure keeps the session. Sign-out (`SessionManager.signOut`) revokes the session family on the server.

Use [`../../MAP.md`](../../MAP.md) for shared API contract/SDK generation rules.
