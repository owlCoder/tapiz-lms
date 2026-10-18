# Tapiz LMS Android — project memory

Current state (2026-10-18): one role-aware Kotlin/Compose app in this monorepo,
package/application ID `rs.tapizlabs.lms`. Students and assistants share the
shell; managers and admins use `apps/android-admin` or the web console.

## Stack

- Kotlin + Jetpack Compose/Material3, Hilt, Retrofit/OkHttp and
  kotlinx.serialization.
- DataStore for auth/theme/language preferences; CameraX + ML Kit for QR.
- minSdk 26, compile/target SDK 36, Gradle wrapper 8.13.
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
`TtlCache` for read-heavy data. Use the current single-palette LMS web design: bundled Inter, serif headings, neutral
surfaces/controls, editorial dashboard cards, searchable settings and featured QR navigation.
Legacy skin preferences map to this palette without clearing account data. Keep shared role-aware components, visible-but-locked gated features and
the existing `StateFlow`/`collectAsStateWithLifecycle` pattern. See
[`../CLAUDE.md`](../CLAUDE.md) and [`../MAP.md`](../MAP.md) for authoritative
rules and navigation.

## Attendance scanner refinement (2026-10-18, 1.181026.1-a)

- Central student Scan opens attendance-only decoding; web-login scanning remains in Settings.
- Central assistant Scan opens `AssistantScanOverlay`: subject, session, inline create, then student “My QR” camera and full roster.
- `GET /attendance/session-roster/:sessionId` merges committed attendance and accepted Valkey pending scans. The poll is uncached and lifecycle-bound at 10 seconds; successful local scans appear immediately.
- Primary chrome is neutral in both themes. `link` carries the blue focus/detail color. Full-screen animated blur is removed; sheets use one coordinated transform and dim scrim.
