# Tapiz LMS Android — project memory

Current state (2026-08-01): one role-aware Kotlin/Compose app in this monorepo,
package/application ID `rs.tapizlabs.lms`. Students and assistants share the
shell; managers and admins use `apps/android-admin` or the web console.

## Stack

- Kotlin + Jetpack Compose/Material3, Hilt, Retrofit/OkHttp and
  kotlinx.serialization.
- DataStore for auth/theme/language preferences; CameraX + ML Kit for QR.
- minSdk 26, compile/target SDK 36, Gradle wrapper 8.10.2.
- Generated `:sdk-android` is included from `packages/sdk/android`; the small
  hand-written `TapizApi`/`AssistantApi` surface covers documented exceptions.

## API and builds

- Debug default: `https://tapiz-rest-api-git-dev-danijel-jovanovis-projects.vercel.app/api/`.
- Production: `https://api.tapiz.site/api/`.
- Local emulator API: `http://10.0.2.2:3001/api/`.
- Override with `-PapiBaseUrl=...`; on Windows keep `local.properties` paths in
  forward-slash form and unset `ANDROID_HOME` if Gradle reports the Windows SDK
  path error.

```bash
./gradlew :app:compileDebugKotlin --console=plain -q
./gradlew :app:installDebug -PapiBaseUrl=http://10.0.2.2:3001/api/
```

## Architecture and UI

The flow is `Screen → ViewModel → Repository → API`. DTOs in `data/model/` are
the only API-coupled app layer; repositories return `Outcome<T>` and use
`TtlCache` for read-heavy data. Keep the eight-skin Ink & Ember theme, solid
surfaces, shared role-aware components, visible-but-locked gated features and
the existing `StateFlow`/`collectAsStateWithLifecycle` pattern. See
[`../CLAUDE.md`](../CLAUDE.md) and [`../MAP.md`](../MAP.md) for authoritative
rules and navigation.

The assistant client includes `Moj raspored`: academic-year timetable reading,
entry details, change-request submission and request status tracking. It uses
`AssistantTimetableRepository` and the generated `TimetableApi`; unknown server
enum values remain tolerant strings in the app model.
