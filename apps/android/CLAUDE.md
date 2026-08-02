# Tapiz LMS (Android) — Claude Code Rules

Native **role-aware** Android client (student + assistant) for the Tapiz LMS
ecosystem. Kotlin + Jetpack Compose (Material3), Hilt, Retrofit +
kotlinx.serialization, DataStore, CameraX + ML Kit. Package `rs.tapizlabs.lms`,
minSdk 26 / targetSdk 36. Debug builds currently default to the dev API
(`https://tapiz-rest-api-git-dev-danijel-jovanovis-projects.vercel.app/api/`);
production is `https://api.tapiz.site/api/`. After login the stored `role`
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
ui/theme         TapizColors (light/dark × 8 skins, TapizSkin), AppColors accessor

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

## Design language — **Ink & Ember** (follow this exactly)

Repalette to `@tapizlabs/ui` "Ink & Ember" (introduced in `2.0.0`; check root
`CLAUDE.md`/`npm view @tapizlabs/ui version` for the current published number,
it drifts) landed 2026-07-10 — see
`../../../_local/reference/standards/design-guidelines.md` and `tapiz-design-system/src/theme.css` for the
canonical web tokens this maps from. **Not** glassmorphism/liquid-glass (that
was tried and rejected — translucent surfaces drowned into content). Component
names keep the `Glass*` prefix for history but are solid. Build every new
screen in this style:

- **Surfaces:** `GlassCard` — solid rounded surface (`RoundedCornerShape(12.dp)`
  ≈ web `--radius-lg`), **`card` fill**, hairline `stroke` border, elevation
  dark 4 / light 8, light press-scale when tappable. Overlay panels (sheet/
  search/notifications/toast) also use `card`; inner chips/inputs/buttons use
  `cardSubtle`. Never hardcode card colours.
- **Colour:** read everything from `AppColors.*` (semantic, theme-aware). Accent
  is **primary (purple)** — `#7759C2` light / `#A989F5` dark, pulled
  byte-for-byte from `@tapizlabs/ui`'s `--color-primary-300/500`; `coral` now
  carries the **ember-orange/signal** role (`#E24329` light / `#FC6D26` dark)
  for danger, `mint` for success. Dark canvas is near-black purple ink
  (`#110E1A → #171321`, not navy, not pitch black); light canvas is
  white/near-white (`#F7F6F9 → #F2F1F5`). Don't introduce new hex literals in
  screens — add a token to `TapizColors` if you truly need one.
- **Skins:** same 8-skin system as the other ecosystem Android apps —
  `TapizSkin` enum (`ui/theme/TapizColors.kt`), persisted via `ThemeStore`
  (DataStore), applied through `ThemeViewModel`/`colorsFor(skin, isDark)`,
  picker in `SettingsComponents.kt` (student + assistant Settings both use
  it). **Fallback default is `TapizSkin.OCEAN`** (`DarkColors`/`LightColors`) —
  differs from Boards (`Default`/purple), cloud-status/android-admin
  (`Graphite`), and Vault (`Crimson`); check this file before assuming a
  shared default across apps. **No theme flash on launch:** `ThemeViewModel`
  seeds the `theme`/`skin` `StateFlow` with a synchronous blocking `ThemeStore`
  read (`themeBlocking()`/`skinBlocking()`, `SharingStarted.Eagerly`), so the
  first Compose frame already has the persisted theme/skin. Same pattern in
  Boards/cloud-status/Vault — keep it when adding a new persisted DataStore
  value that affects first render.
- **Background:** `GradientBackground` = canvas gradient + two primary (purple)
  radial corner glows with Boards' geometry (radius 700/600), visible in
  **both** themes (dark 0.09/0.05, light 0.14/0.10). The dark-mode glow is what
  keeps the canvas from reading as flat ink — don't zero it out.
- **Auth:** `AuthScaffold` is the shared boards-style centered-card layout —
  `GradientBackground` + a vertically-centered logo/title/subtitle above an
  `AuthFormCard`. (This replaced the previous animated hero + drifting
  ambient-glow auth scaffold; don't reintroduce that.)
- **Buttons/actions:** icon + label always; loading = small spinner + label
  ("Prijavljivanje…"). `GlassButton` (primary) is flat — no offset/glow shadow
  behind the active fill, matching web `btn-primary`'s no-offset-shadow rule;
  don't reintroduce the old cyan-glow shadow.
- **Radius:** everything is on the 2.0 scale now — 12dp for cards/buttons/pills/
  icon chips/banners (`--radius-lg`), 8dp for text fields (`--radius-md`), 16dp
  for large overlay panels (search/dropdown sheets, `--radius-xl`), 20dp for
  the biggest surfaces (toast, QR plates, camera preview, `--radius-2xl`).
  Two deliberate exceptions stay off-scale: the QR scanner reticle border
  (28dp, a decorative frame, not a themed surface) and `GlassBottomBar`'s
  outer floating-pill shape (30dp, a fully-rounded pill by design, not a card
  radius). Don't introduce new off-scale radii — pick from 12/16/20 (or 8 for
  inputs) based on role.
- **Icons:** every primary action and stat has a tinted icon chip
  (`accentSoft`/colour-soft rounded square). `EmptyState(icon = ...)` for empty
  screens. Top-bar *actions* (search/add/edit/delete) use `CircleIconButton`;
  the **back button is `BackArrowButton`** — a plain Boards-style arrow with no
  chip (shared by `AppTopBar`, `SheetOverlay`, `NotificationsOverlay`).
- **Calendar selection:** selected day = soft `accentSoft` fill + primary text,
  **no border**; today keeps a thin primary ring *only when not selected*.
  Attendance markers are small primary dots driven by real `recordedAt`.
- **Lists:** `SkeletonList` while loading, `EmptyState` when empty, `ErrorBanner`
  on failure; `Refreshable` (pull-to-refresh) bypasses the cache.
- **Text:** `PageHeader`/`SectionHeader`. Page/top-bar headers are Boards-style:
  compact 52dp bar, single-line 22sp SemiBold title, **no subtitle**, and
  **transparent over the canvas** — `TopBarScrim` paints the canvas colour
  (no frosted/lighter band, no haze); `AboutScreen` is a direct port of the
  Boards `Scaffold`+`TopAppBar` structure. Long titles ellipsize
  (`TextOverflow.Ellipsis`, e.g. subject name in `AppTopBar`).
  The in-app changelog was removed from "O aplikaciji" (2026-07-01) — release
  notes live on the Play listing + `CHANGELOG.md`; don't reintroduce it.

### Overlays over full routes (the command-palette pattern)

Lightweight, frequently-opened surfaces are **overlays with a blurred backdrop**,
not new nav destinations:
- **Search** = command palette (`SearchOverlay`): dimmed scrim, panel drops in
  from the top, inline input, live debounced results. Opens from the Home
  top-bar search icon.
- **Notifications** = bottom-sheet (`NotificationsOverlay`): slides up, back
  arrow + title header (no drag handle), tap-outside to dismiss.
- Both are driven by `var open by rememberSaveable` in `MainScaffold`, and the
  content behind them gets an animated `Modifier.blur(backdropBlur)` (≈14.dp,
  no-op below API 31). Reuse this pattern for any new quick-access surface.

Localisation: UI strings are Serbian (Latin, `sr-Latn`) by default, with a full
English translation available. i18n lives in `ui/i18n/` (`AppLanguage` SR/EN,
`Strings` + `SrStrings`/`EnStrings`, `LocalStrings`, `stringsFor`, `const
LANGUAGE_SELECTION_ENABLED = true`), a `LanguageStore` pref (DataStore), and
`LocalStrings` is provided in `MainActivity`. The language picker in both
student & assistant Settings is live. `EnStrings` is fully translated — keep it
in sync whenever a new field is added to `Strings`.

## Navigation

- `MainScaffold` owns the authenticated `NavHost` (4 tabs + detail destinations)
  **and** the search/notification overlays. Tabs switch via `selectTab` (single
  `popUpTo(HOME)` so back-stack stays sane). Detail screens slide in from the
  right; tab changes fade + rise.
- The QR scanner is a top-level destination with its own back button.

## Checks before committing

```bash
unset ANDROID_HOME && ./gradlew :app:compileDebugKotlin --console=plain   # 0 warnings
unset ANDROID_HOME && ./gradlew :app:installDebug                          # smoke on emulator
```

Keep warnings at zero (prune unused imports). Commit per logical change with
Conventional Commit messages; verify on the emulator before pushing to `main`.
Update `README.md` / `docs/PROJECT_MEMORY.md` when scope changes; there is no
roadmap file in this app.
