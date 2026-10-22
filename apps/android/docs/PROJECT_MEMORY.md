# Tapiz LMS Android — project memory

Current state (2026-10-22): one role-aware Kotlin/Compose app in this monorepo,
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

- Debug and release default (production): `https://tapiz-api-prod.vercel.app/api/`.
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

## Experience refinement (2026-10-18, 1.181026.2-a / versionCode 41)

- `DashboardTools` renders only shortcut content; `FeatureHubOverlay` is hoisted outside lazy
  items so its viewport, keyboard and back handling remain bounded. Both roles expose all tools
  and up to three pins. No copies of Subjects/Attendance/Settings in the shortcut grid.
- `ExperienceStore` saves device-only, role-separated pins and home section visibility; density
  and contrast are shared display preferences. Unknown IDs are filtered and lists capped at three.
- Both roles use one searchable SettingsScreen, including profile/security entry, empty search
  feedback, compact spacing, stronger contrast, and resettable home customization.
- Student `WeekScreen` consumes generated AgendaApi through AgendaRepository (60-second TTL,
  offline fallback, registered logout cache cleanup). Times group in the device zone; native
  subject tabs and fixed-origin web targets accept positive entity IDs only.
- `ApiQueryConverters` formats OffsetDateTime queries with required seconds. Default toString()
  drops `:00`, which the strict API datetime schema rejects. Generated client files stay untouched.
- Student subject titles are URI-encoded; readable horizontal subject tabs expose every label
  and bring the selected deep-linked tab into view. Sheets have a close button, topmost Back
  handling and an 80% cap relative to available keyboard space. No animated full-screen blur.
- Assistant live-session expiry tick runs only while STARTED; redundant institution clock was
  removed. Dashboard refresh now refreshes metrics and activity alongside subjects.

- Contextual number/time serializers are app-owned: numeric JSON decimals are accepted without
  precision loss and written as numbers; datetime JSON bodies preserve required seconds. This
  fixes student profile `grupa` and numeric scoresheet fields without editing generated sources.
- Subject detail reads run concurrently with a four-request bound and cancel stale loads. Existing
  repository TTLs, offline fallback, session/attendance join and mutation behavior are preserved.
- Account/password/PIN/QR-create/form-builder sheet bodies use bounded internal scrolling; live
  session picker is lazy. Large text and keyboard input do not push final actions off screen.

## Production release (2026-10-21, 1.211026-a / versionCode 42)

- Both Android apps use the production Vercel API by default; preview/dev is retired. Local
  API overrides remain available. Web links and QR approval use the exact production web host.
- Attendance counts and student term rows merge realizations by (sessionType, sessionNumber).
  Assistant summary views continue to consume API-computed statistics.
- Student bottom navigation exposes Scores second; Subjects is available in Home tools and
  as a pin, while My week remains in All tools. Existing score pins are filtered out.
- Signing files remain local and ignored; release bundles require a signing configuration.


## Native web parity and UI polish (2026-10-22, 1.221026.1-a / versionCode 45)

- Main is the delivery branch. Only LMS Android is in scope; Admin stays untouched.
- Everyday student/assistant flows are native: posts/polls, materials/uploads, practical
  submissions/grading, exams/conflicts, cards, syllabus, team, academic calendar and study overview.
  Large editors and transcript PDF have explicit web handoffs.
- Use ContentCard for vertical content and NavigationCard for list destinations. GlassCard
  itself uses a Box; unwrapped direct text/actions would overlap. MetadataRow shares readable
  icon/text alignment. Dashboard navigation uses quiet left-aligned NavigationTiles.
- Flashcard study controls precede management, with explicit card/set labels and a set menu.
  Previous/next arrows match their direction; destructive actions use the shared danger treatment.
- Notification preferences track the last persisted category snapshot. Save stays visible while
  scrolling and enables only for changes. Updating snooze cannot mark a category draft saved.
- Full switch rows are tappable and expose one switch target. Shared buttons use one interaction
  source for press feedback, click and disabled semantics, with room for wrapped labels.
- Local QA uses the isolated loopback API, Storage and DEMO identities. Release signing stays
  ignored; Gradle calls with local/production properties must run sequentially.


## Navigation and score refinement (2026-10-22, 1.221026.2-a / versionCode 46)

- Theme/language and subject filters use one SegmentedTabs primitive. Radio/tab semantics,
  full labels, neutral selection and intrinsic row heights are shared across both roles.
- Cards and icon buttons own one press/click target; profile and overflow actions are labeled.
  Bottom tabs expose selection and allow larger labels to wrap.
- Score sheets collapse only from their header. Cells stay server-computed; display summaries
  mirror web grades/SheetCard: no summary when a formula exists, otherwise capped numeric columns
  only (at least two). Effective thresholds use explicit values or rounded 51% of max points.
- All delivery is on main. The existing PR-only CI gate now targets only main, retaining local
  Android checks and the combined TS/Kotlin contract-drift check.

## Flashcard sharing and request reduction (2026-10-22, 1.221026.3-a / versionCode 47)

- Web parity: students can create/copy a public link for their personal set, see its expiry,
  renew an expired link and revoke access with a confirmation. The warning explicitly states
  that anyone with the link can read questions and answers without signing in. No messaging
  is automatic; copying uses the native clipboard. Assistant-published sets stay read-only.
- `FlashcardRepository` separates this domain from the other learning reads. Generated SDK
  handles mutations; only nullable GET uses raw-body decoding. Share state is never cached.
- Sets/published lists cache for 60 seconds, contents for 30; simultaneous readers coalesce.
  Clear through `CacheModule` on logout, or the explicit Refresh button. Creating/deleting cards
  invalidates counts; editing invalidates contents only; renaming keeps card contents. The VM
  reloads only affected data and no longer issues duplicate card reads after set creation.
- Regression tests use MockWebServer request counts and the local DEMO MySQL/API. They verify
  null JSON, ownership, anonymous reads, immediate revoke, replacement token, expiry/renewal,
  clipboard, cancel, back hierarchy and activity recreation. Functional tests never use production.
- Detailed release evidence: `docs/QA_2026-10-22_FLASHCARD_SHARING.md`.

## Quiz history and concurrent caching (2026-10-22, 1.221026.4-a / versionCode 48)

- Subject quizzes now have separate Start/My attempts actions. Closed quizzes allow history
  without starting an attempt. The sheet shows the best API percentage, decimal point totals,
  local submission timestamps and one expandable attempt. Backend omission of detailed answers
  remains authoritative; the app shows an explicit unavailable message. Empty history is distinct.
- QuizHistoryViewModel loads only on opening/refresh. Expanding answers uses the returned data,
  with no additional HTTP calls. No result cache persists potentially withdrawn feedback. Refresh
  clears old detail state; switching/closing cancels the previous request. The VM survives recreation.
- TtlCache no longer increments a global generation on every key invalidation. A request may
  publish only while it is still the registered request for its own key. Unrelated requests keep
  coalescing; superseded requests cannot overwrite a fresh value or remove a new session's request.
- Local demo fixtures include a closed quiz with two submitted scores, deferred feedback and an
  empty history. Fixtures wait for normal write-behind persistence before starting another attempt.
- Regression evidence: docs/QA_2026-10-22_QUIZ_HISTORY.md; release checks use local DEMO data only.

## Assistant teams (2026-10-22, 1.221026.5-a / versionCode 49)

- Teams are a daily native assistant workflow: list, create/rename/delete, bulk member selection
  and individual removal with confirmation. Student My team stays read-only.
- `TeamsRepository` consumes six existing generated operations. Rename omits scoreColumnId so
  a web-linked score column survives. Bulk results preserve added/duplicates and use one request.
- List caching is 30 seconds, coalesced and registered in CacheModule; writes invalidate only
  the affected subject and update UI from returned teams. No mutation-triggered list GET.
- Roster reads are deferred to the add-member picker; explicit refresh invalidates enrollment
  cache/offline data. Filters exclude assigned students, selection is capped at 200, and
  SavedStateHandle retains editor drafts and member selections.
- The assistant catalog/pins and subject details both navigate natively to Teams. Archived
  subject links remain bound to that subject; labels include academic year/program.
- Team randomization and team score tables remain on the web, using the same contracts.

## Sign-ins and devices (2026-10-22, 1.221026.6-a / versionCode 50)

- Both roles open `ui/accountaccess` from shared Settings. Active devices and sign-in history
  use separate lazy tabs, search and explicit refresh, with confirmation for sign-outs.
- `isCurrent` comes only from the API. Bulk sign-out is shown only with a current marker and
  another active session. A current-device revoke clears local auth/profile/session caches
  using the existing AuthRepository.logout flow, then root navigation returns to login.
- `AccountAccessRepository` maps generated DTOs directly in `data/model/AccountAccessModels`;
  no encode/decode round trip and no persisted activity. AuthApi UUIDs require ApiUuidSerializer.
- `AccountAccessViewModel` shares in-flight reads, reuses only its current screen's tab snapshot,
  and revalidates on resume. Other-device mutations reconcile once because their envelopes
  contain no remaining-device data; current-device revoke never reloads a revoked identity.
- API and refresh clients use AndroidClientIdentity (x-tapiz-client=android and a coarse app
  User-Agent). No hardware/device identifier is added. History displays only API-provided
  device descriptions, new-device flags and truncated network prefixes.
- LocalDeviceSession is an instrumentation-only independent client for DEMO browser sessions;
  tests verify actual access/refresh rejection and ownership instead of just hiding a row.

## Syllabus linked materials (2026-10-22, 1.221026.7-a / versionCode 51)

- The existing student subject Plan rada entry opens `ui/syllabus`, retaining standalone and embedded layout support. Weekly cards now expose the web's material links through a native description/attachments sheet.
- `SyllabusAccess` / `SyllabusRepository` reuse enrolled subjects, generated syllabus reads, the existing student grouped materials cache and the material signed-URL endpoint. Fetch materials only if weeks contain links; index once and never fetch details individually. Direct syllabus mapping replaces JSON round trips.
- ViewModel coalesces active refresh/download work, cancels obsolete subject/detail jobs, retains selection through SavedStateHandle and refreshes only materials on partial retry. A 403 drops linked material data and displays the shared LockedPanel/UpsellSheet; weekly topics remain visible.
- Instrumentation fixtures create their own DEMO materials/week, use local storage and remove exact created IDs. External viewer handoff is captured by an ActivityMonitor after a real signed-URL request; a separate test downloads both PDF bodies.

## Material request optimization (2026-10-22, 1.221026.8-a / versionCode 52)

- MaterialsViewModel binds once per subject, coalesces active list/detail/download reads and guards mutations before launch. Subject changes and detail closure cancel stale work.
- Successful same-folder edits/uploads/attachment removals do one detail read and patch loaded list rows in place. Only create/delete and folder changes reload page 1: API ordering uses folder, sortOrder and createdAt, so folder moves must not be patched as if ordering stayed fixed.
- A committed mutation is counted once even if detail reconciliation fails; retry reads only the detail. Selected-id state keeps failed detail sheets open. Duplicate detail-opening paths after save are removed.
- MaterialModels owns direct projections shared by grouped, paginated and detail reads. Existing StudentRepository offline invalidation and session cache cleanup stay in place; signed URLs are fetched only on tap.
- MaterialsScreen uses a lazy attachment list, an explicit refresh action and the shared destructive confirmation. MaterialsEnvironment supplies role/viewer dependencies; MaterialAccess keeps ViewModel request-budget/race tests independent of Android services.
- Desktop cleanup archives release AAB/QA items only, preserving personal files. Local archive: `_local/artifacts/android-releases/{lms,admin}/<version>/`; new QA reports go under the LMS version's `qa/`, with only the newest LMS AAB on Desktop.

## Settings and input focus (2026-10-22, 1.221026.9-a / versionCode 53)

- User requested neutral focus instead of the blue login ring and a clearer Settings page. Shared GlassTextField now uses primary for outline/cursor/selection handles, with a low-opacity primary selection fill; link/chart colors stay separate.
- Settings uses shared SettingsGroup / inGroup SettingsNavRow rows. Theme/language remain directly accessible, while density/contrast and home sections move into short wrap-content sheets capped by shared SheetOverlay. Standalone profile rows keep their existing geometry.
- Query and panel selection survive recreation. Search resolves individual account actions, and all existing role-specific callbacks, PIN/biometric configuration and licensing behavior remain wired.
- SettingsScreen reports panel visibility through the student NavHost and assistant wrapper. Each scaffold tracks it independently of Home overlays so floating navigation cannot overlap or intercept the panel; disposal restores the normal bar.
- SettingsAppearanceUiTest uses real MainActivity with local DEMO sign-ins, focus pixel checks in both themes, IME Next, preference changes/restoration, panel recreation/Back, search/no-results, assistant licensing and device navigation. Account/notification tests retain real action checks; scrolling centers rows above the floating bar.
- Release AAB is the only current Tapiz AAB on Desktop. QA and old packages stay under `_local/artifacts/android-releases/lms/<version>/`.
