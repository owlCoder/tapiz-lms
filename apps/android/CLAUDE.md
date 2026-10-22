# Tapiz LMS (Android) — Claude Code Rules

Native **role-aware** Android client (student + assistant) for the Tapiz LMS
ecosystem. Kotlin + Jetpack Compose (Material3), Hilt, Retrofit +
kotlinx.serialization, DataStore, CameraX + ML Kit. Package `rs.tapizlabs.lms`,
minSdk 26 / targetSdk 36. Debug and release builds default to the production API
(`https://tapiz-api-prod.vercel.app/api/`); local development uses `-PapiBaseUrl=...`. After login the stored `role`
(`student` / `assistant`) picks the navigation
graph — see `ui/navigation/MainScaffold.kt` (dispatcher), `StudentScaffold`
(in the same file) and `AssistantScaffold`. Managers/admins use the web console
and are rejected at login. Heavy edit flows (quiz/forms builder, scoresheet grid,
reports/PDF) stay **web-only**; the app shows read-only/response-only views or
omits them. **Todos and Documents are assistant-only by backend contract**
(every route `roles: ["assistant"]`; web only has `pages/assistant/TodosPage.tsx`
/ `pages/assistant/nastava/DocumentsPage.tsx`, no student page) — don't add
student screens for these, that's not a gap. **Office Hours and Forms are
student+assistant** by backend contract (`officeHoursContracts.ts`/
`formContracts.ts` each have a `roles: ["student"]` subset alongside the
assistant routes) and already have screens for both roles: assistant gets
dedicated top-level screens (`ui/assistant/officehours`, `ui/assistant/forms`,
`OfficeHoursRepository`/`FormRepository`), while the **student** side is
integrated as per-subject tabs inside `SubjectDetailScreen`
(`SubjectTab.Konsultacije`/`SubjectTab.Forme` — booking/cancel via
`vm.toggleBooking`, fill/review via `StudentFormFillSheet`), not a separate
top-level route or nav destination — no standalone `ui/officeHours`/`ui/forms`
package exists for the student side; check `SubjectDetailScreen.kt`/
`SubjectDetailViewModel.kt` first before assuming it's a gap. Tapiz Mail
(webmail) is a deliberate exception — web-only, not ported into this app.

## Build & run (Windows gotcha)

- `local.properties` must use **forward slashes**: `sdk.dir=C\:/Users/.../Android/Sdk`. The file keeps two `sdk.dir` lines (Danijel / owl) — only one active (uncommented). Before building, check the active line matches the current OS user (Claude Code runs as `owl`); the wrong user produces `AccessDeniedException` on SDK jar files, not a "SDK not found" error.
- Build with `ANDROID_HOME` unset or it breaks Gradle on Windows:
  `unset ANDROID_HOME && ./gradlew :app:compileDebugKotlin` (or `:app:installDebug`).
- Quick compile check: `./gradlew :app:compileDebugKotlin --console=plain -q`.
- Override the API for a local server with
  `./gradlew :app:installDebug -PapiBaseUrl=http://10.0.2.2:3001/api/`.
- Emulator screenshot: `adb exec-out screencap -p > shot.png` (downscale with
  Pillow if a tool rejects >2000px). For `adb shell input tap X Y`, screenshots
  are ~320-wide but the device is 1280×2856 → multiply x by ~4, y by ~3.97.
  Wake the device first (`adb shell input keyevent KEYCODE_WAKEUP`). **Delete
  `*.png` before committing.**

## Architecture (Clean-ish, one direction)

```
data/model       kotlinx.serialization DTOs — the ONLY contract-coupled layer
                 (tolerant: ignoreUnknownKeys, optional fields, defaults)
data/remote      TapizApi (Retrofit), AuthInterceptor
data/repository  one repo per domain; in-memory TtlCache; Outcome<T> results
core             Outcome, TtlCache, DateFormat, AttachmentDownloader, DI
ui/<feature>     <Feature>ViewModel (Hilt) + <Feature>Screen/Overlay (Compose)
ui/components    design-system primitives (see below)
ui/navigation    Routes, UserRole, MainScaffold dispatcher → Student/Assistant
                 scaffold, role-aware GlassBottomBar (takes a List<TabItem>)
ui/assistant     assistant-only screens (dashboard, subjects, attendance, scores,
                 forms, analytics, settings/license)
ui/gating        feature gating: LocalEntitlements.hasFeature(key), LockableNavRow,
                 LockedPanel, UpsellSheet (web usePlan() parity)
ui/theme         TapizColors (one neutral light/dark palette), AppColors accessor

Both roles share polish primitives — do NOT fork per-role visuals: ThemePickerCard
+ SettingsNavRow (SettingsComponents.kt), InlineSearchField (filter long lists),
SegmentedTabs, HelpButton/HelpTooltipOverlay, AppTopBar(insetTop=true for overlaid
bars so the title clears the status bar), and the chart primitives (AttendanceDonut,
ChartLegendRow, StackedAttendanceBar) for attendance/analytics. The assistant
dashboard mirrors the student HomeScreen (eyebrow greeting + avatar, no help button).
Assistant profile/logout lives in the dashboard avatar → AssistantProfileOverlay
(calls AuthRepository.logout). NOTE: `auth/student-profile` is student-only (403 for
assistants), so the assistant profile sheet shows identity + account actions, not an
editable form. RootNavigation's onLoggedOut is a no-op, so a logout button MUST clear
the token itself first.

Feature gating: EntitlementsRepository resolves effectivePlan =
licenseSnapshot.plan ?? jwt.plan ?? "starter" → feature set via /plans/catalog
(FALLBACK_PLAN_CATALOG offline). Gated student items (notifications/materials/
quizzes) and assistant items (forms/analytics) show **visible-but-locked** with
an UpsellSheet; a gated-endpoint 403 maps to a lock via Outcome.isFeatureLocked,
never an error. Assistant QR is a backend-rendered base64 PNG (no client encode).
```

Rules:
- Route/screen → ViewModel → Repository → `TapizApi`. Screens never call the API.
- ViewModels expose a single `StateFlow<...UiState>`; UI is `collectAsStateWithLifecycle`.
- Wrap API calls in `apiCall { }` → `Outcome.Success/Failure`; never throw to the UI.
- **Cache reads** in the repo with `TtlCache` (data that changes rarely), and
  invalidate on the matching mutation + on `logout` (`clearCache`). New repos:
  `@Inject constructor` + `@Singleton` (Hilt auto-provides; no module needed).
  When you add a repo with a cache, clear it in `AuthRepository.logout()`.
- When the API shape differs, fix it in `data/model` — those are the only
  contract-coupled files. (e.g. fractional `points` must be `Double`, not `Int`.)
- Mirror the web student role: see `../web/src/pages/student/`. Do not
  pull in truly assistant-only features (analytics, score editing, attendance
  session management, etc.) — see the intro paragraph above for the
  Todos/Documents/Office Hours/Forms role split and Tapiz Mail exception.

## Design language — current LMS web parity (2026-10-18)

The user explicitly requested the Android UI to match the current LMS web. This supersedes the
retired eight-skin / accent-chrome guidance. Canonical values are in
`../../packages/ui/src/theme.css`, especially `html:root` and `html:root:not(.dark)`.

- One neutral light/dark palette; legacy skin preferences resolve to it without resetting user data.
- Bundled Inter for body/controls, serif `Editorial` for page titles and dashboard greetings.
- `GlassCard` is a solid 16dp surface, primary buttons use inverse ink/white, and selections use
  `selectedSoft`. Blue is for links and charts; shared input focus outlines, cursors and selection handles use neutral `primary` (ink/white). Status colors keep their meaning.
- Shared `EditorialHeader`, `DashboardHero`, neutral tabs/forms/rows, large standalone empty-state
  glyphs and consistent 80% sheets. No page-local alternative control geometry.
- Bottom navigation keeps all labels visible and features a complete raised QR scan disc. Do not
  clip that disc to the bar's rounded rectangle, and paint the outline behind it.
- Auth uses a single credentials form, followed by the bound 2FA challenge when needed. Accept
  six-digit verification or ten-character recovery codes; never truncate recovery input to six.
- Both roles use the same searchable SettingsScreen, preserving theme/language/PIN/biometrics and supporting density, high contrast and home customization.
- `DashboardTools` is lazy-list content only; hoist `FeatureHubOverlay` outside the list. Pins are role-specific, limited to three and never duplicate bottom-nav destinations.
- Student `ui/agenda` uses generated AgendaApi. Retrofit OffsetDateTime query parameters must use `ApiQueryConverters` (required seconds), and agenda destinations accept only typed positive IDs.
- Keep `StateFlow`, lifecycle refresh, repository caches, role gates and native QR behavior intact.
- Follow `../../../_local/reference/standards/design-guidelines.md`; localise all new copy in SR/EN.

## Navigation

- `MainScaffold` owns the authenticated `NavHost` (4 tabs + detail destinations)
  **and** the search/notification overlays. Tabs switch via `selectTab` (single
  `popUpTo(HOME)` so back-stack stays sane). Detail screens slide in from the
  right; tab changes fade + rise.
- The central Scan action is role-aware: student scans the session code; assistant opens `AssistantScanOverlay` to select/create a session and scan student personal codes. Web-login scanning remains separate in Settings.
- Scanner roster polling uses `/attendance/session-roster/:sessionId`, every 10 seconds only while lifecycle STARTED; accepted scans appear immediately without forcing a DB flush.
- Do not animate full-screen blur behind sheets. Keep the stable dim scrim and coordinated sheet transform.

## Checks before committing

```bash
unset ANDROID_HOME && ./gradlew :app:compileDebugKotlin --console=plain   # 0 warnings
unset ANDROID_HOME && ./gradlew :app:installDebug                          # smoke on emulator
```

Keep warnings at zero (prune unused imports). Commit per logical change with
Conventional Commit messages; verify on the emulator before pushing to `main`.
Update `README.md` / `docs/PROJECT_MEMORY.md` when scope changes; there is no
roadmap file in this app.
