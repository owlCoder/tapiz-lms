# tapiz-lms / apps/android — Map

> Per-app navigation map. Read this before exploring. See [`CLAUDE.md`](CLAUDE.md) for rules.
> Native Kotlin/Compose student + assistant client. Package `rs.tapizlabs.lms`.

## Structure

- `app/src/main/java/rs/tapizlabs/lms/`
  - `core/` — `Outcome`, `TtlCache`, `DateFormat`, `AttachmentDownloader`, Hilt DI.
  - `data/model/` — kotlinx.serialization DTOs, the **only** contract-coupled layer (tolerant: `ignoreUnknownKeys`, optional fields, defaults).
  - `data/remote/` — hand-written `TapizApi` (Retrofit) + `AuthInterceptor`. A small fallback surface (~160 lines) for endpoints not in the generated client: 2FA/TOTP, `licenseCurrentRaw` (raw-body workaround), nullable `flashcardShareRaw`/`myTeamRaw`/`mySubmissionRaw`/`myFormResponse`, multipart practical/material file uploads, `downloadAttachment`, the `knowledge` (quiz) domain, `renameDocument`, and student forms (`studentFormView`/`myFormResponse`/`submitFormAuth`). Everything else is on the generated `:sdk-android` client (same `Retrofit`/`OkHttpClient` instance — `NetworkModule.kt`). `AssistantApi.generateSession`/`invalidateSession` also stay hand-written — their legacy number-or-numeric-string request bodies aren't representable in Kotlin codegen (see root `tapiz-lms/MAP.md` codegen gotchas).
  - `data/repository/` — one repo per domain, `TtlCache`-backed, returns `Outcome<T>`.
  - `ui/<feature>/` — `auth`, `home`, `agenda` (student seven-day API agenda), `learning` (exams/cards/team/study overview/academic calendar), `syllabus` (weekly topics with linked materials and attachment actions), `posts` (full posts/polls and assistant actions), `materials` (paged reads and uploads), `practical` (student submissions and assistant grading), `personalization` (shared role tools/pins/home customization), `subjects`, `attendance`, `scores`, `quiz`, `news`, `notifications`, `profile`, `settings`, `search`, `assistant` (assistant-only screens), `gating` (feature gating/UpsellSheet), `components` (design-system primitives), `navigation` (Routes, `MainScaffold` dispatcher), `theme` (`TapizColors`/`AppColors`, the single current web palette), bundled `res/font/inter_variable.ttf`.
- `docs/` (+ `docs/archive/`) — `PROJECT_MEMORY.md` and historical decision notes.
- `gradle/` + `gradle/wrapper/` — this app's own Gradle wrapper.
- `play-store-assets/`

## `:sdk-android` dependency

`settings.gradle.kts` `include(":app", ":sdk-android")`, with `:sdk-android`'s `projectDir` pointed at `../../packages/sdk/android` (a real `com.android.library` module wrapping the generated Kotlin SDK — see `packages/sdk/android/MAP.md`). `app/build.gradle.kts` depends on it (`implementation(project(":sdk-android"))`), provided via Hilt in `NetworkModule.kt` on the same `Retrofit` instance as `TapizApi`/`AssistantApi` (no second HTTP runtime). Consumption pattern: repositories call the generated `*Api` classes and map the strict generated DTOs onto the app's tolerant `data/model` types (e.g. `NewsRepository`, `NotificationRepository`, `EntitlementsRepository`, `OfficeHoursRepository`, `StudentRepository`/`AssistantAttendanceRepository`). The Android-filtered spec only contains routes whose contract `clientTargets` includes `"android"` — TS-only domains have no Kotlin API class at all.

## Where to look (manual — keep terse)

| Task | Start here |
|---|---|
| Add/change a screen | `ui/<feature>/<Feature>ViewModel.kt` + `<Feature>Screen.kt`; route → ViewModel → Repository → `TapizApi`, screens never call the API directly |
| Add/change an API call (unmigrated/fallback domain) | `data/remote/TapizApi.kt` + matching `data/model/` DTO; wrap in `apiCall { }` in the repository |
| Use the generated SDK instead | `:sdk-android` module (`packages/sdk/android/MAP.md`) — covers every contract with `"android"` in `clientTargets`; see `NewsRepository.kt`/`NotificationRepository.kt`/`EntitlementsRepository.kt`/`OfficeHoursRepository.kt` for the consumption pattern |
| Home shortcuts, density, contrast and sections | `data/local/ExperienceStore.kt`, `ui/personalization/`, `ui/settings/SettingsScreen.kt` (shared by both roles) |
| Student agenda / safe deep links | `data/model/AgendaModels.kt`, `AgendaRepository.kt`, `ui/agenda/`; `ApiQueryConverters.kt` keeps required datetime seconds in Retrofit query values |
| Feature gating / entitlements | `ui/gating/` (`LocalEntitlements`, `LockableNavRow`, `UpsellSheet`), `EntitlementsRepository` |
| Design language (current LMS web palette, Inter + serif headings, solid surfaces — `Glass*` names are historical) | `ui/components/` (`GlassCard`, vertical `ContentCard`, `NavigationCard`/`NavigationTile`, `MetadataRow`, etc.) + `CLAUDE.md` "Design language" section |
| Build/run gotchas (Windows) | `CLAUDE.md` "Build & run" section — `local.properties` forward slashes, `unset ANDROID_HOME` |

This map is intentionally hand-maintained. The retired `scripts/gen-map.mjs`
did not recognize the Gradle/Kotlin source layout; do not reintroduce its empty
`AUTO` block.

Production release (2026-10-21): both builds default to the production Vercel API, with local
`-PapiBaseUrl=...` overrides. Student navigation is Home / Scores / Attendance / Settings;
Subjects and My week remain in Home tools. Attendance summaries and term rows merge
realizations by (sessionType, sessionNumber). Release signing files are local and gitignored.

## Local device QA

Use only the isolated MySQL stack and `@demo.tapiz.local` identities. Seed with
`apps/api/scripts/local/androidFixtures.ts` and `ops/local-mysql/api.env`; the fixture refuses other DBs/hosts.
Run the API with that env and its explicit dotenv path, plus the local Storage service described in
`ops/local-mysql/README.md`. Set `adb reverse tcp:3001 tcp:3001`, then from this Gradle root:

```sh
./gradlew :app:connectedDebugAndroidTest -PapiBaseUrl=http://127.0.0.1:3001/api/
```

A local override sets `LOCAL_TEST_MODE`, package suffix `.local`, local web origin and a loopback-only
network interceptor (including auth refresh). External URLs are blocked in local tests; redirects are disabled.
Integration tests refuse to start without that mode. Use `-PwebBaseUrl=...` only for another local web origin.
A separately run API on port 3101 avoids dev watch restarts during the suite; reverse that port and change the override accordingly.
`src/debug/LocalTestDependencies` is a Hilt entry point used only by instrumentation; no QA dependencies ship in release.
Required nullable JSON fields are encoded explicitly; optional default-null request fields remain omitted.
Top-level JSON `null` responses use a raw body because Retrofit's object converter otherwise rejects them.

Screenshots use AndroidX `PlatformTestStorageRegistry`; AGP retains them under
`app/build/outputs/connected_android_test_additional_output/`. Keep them with the HTML/JUnit report
before another device run replaces the output. The release QA report also covers 130% system font scale.
Native editors retain their draft fields on activity recreation; assignment uploads use the lower
of the assignment limit and the API production request ceiling (4 MB plus multipart framing).
Large editors use explicit web links; no authentication token is put in a URL.

UI polish (2026-10-22): use ContentCard for vertical card content; GlassCard is a Box and
multiple direct children overlap. NavigationCard owns title/metadata/chevron for tappable lists.
Shared buttons expose disabled semantics and let long labels wrap. Notification preference
Save is fixed below its list; snooze mutations never mark a category draft as saved.

Navigation/score refinement (2026-10-22): SegmentedTabs also owns settings pickers;
selectable controls expose tab/radio semantics. ScoreOverview.kt mirrors web display summaries
without evaluating formulas or double-counting them; score cells remain API-computed.

Flashcard sharing (2026-10-22): `FlashcardRepository` owns sets/cards/share operations, with
60-second list and 30-second content caches registered in `CacheModule` for session cleanup.
Personal and published IDs use separate cache keys. Sharing always reads live state;
`ShareFlashcardsOverlay` creates/copies/revokes links and renews expired ones, with a
confirmation before revoke. URLs derive from `WEB_BASE_URL`, including the local QA origin.
Only affected cards/counts reload after a mutation; the top-right Refresh bypasses caches.
`LocalApiJourneyTest` checks anonymous public reads, ownership, expiry and immediate revoke;
`LocalUiJourneyTest` covers copying, cancellation, recreation and SR/light + EN/dark.

Quiz history (2026-10-22): `ui/quiz/QuizHistoryViewModel` / `QuizHistoryOverlay` uses the
`QuizHistoryReader` projection of QuizRepository. History always reads live state for one
selected quiz and expands feedback already supplied in that response; never persist answers
or infer unpublished feedback. The My attempts action is available for closed quizzes too.
`DateFormat.localDateTime` converts submission timestamps to the device timezone. The shared
TtlCache uses in-flight request identity per key, so invalidating A preserves B's shared load;
invalidation/clear still prevents an obsolete request from publishing into the cache.

Assistant teams (2026-10-22): `ui/assistant/teams` / `TeamsRepository` use six generated
TeamsApi operations, with tolerant `AssistantTeamModels`. The tool can be pinned and subject
links pass the exact subject ID (including archived subjects). Name/search/selection drafts
use SavedStateHandle. List reads coalesce for 30 seconds; CacheModule clears them on logout.
Mutations patch the visible list from API responses and invalidate only that subject's cache.
The enrollment roster loads on picker opening; explicit picker refresh clears the roster cache.
Bulk additions never move students from another team, and deletions preserve subject enrollment.

Account access (2026-10-22): `ui/accountaccess` / `AccountAccessRepository` consume four generated
AuthApi operations. Both Settings routes expose Sign-ins and devices. Screen-local tab snapshots
load lazily, share active refreshes and revalidate the selected tab on resume; no disk/TTL activity cache.
A successful other-device revoke performs one authoritative list refresh. Current-device revoke uses
AuthRepository.logout through SessionCleaner, including profile and session cache cleanup, with no
post-revoke protected read. `AndroidClientIdentity` marks API and authenticator refresh requests with
coarse app identity. `ApiUuidSerializer` handles generated contextual session UUIDs in NetworkModule.

## Syllabus material links (2026-10-22)

- `ui/syllabus/SyllabusPanel` / `SyllabusViewModel` handle the existing syllabus learning route.
- `SyllabusRepository` combines generated syllabus reads with StudentRepository's shared subject materials cache and MaterialRepository's uncached signed attachment URLs. There are no per-week or material-detail reads.
- Links resolve only against the student-visible subject response; unknown/deleted/draft IDs are skipped. Materials failures/locks do not hide the weekly topics. Explicit refresh invalidates only this subject's materials.

Material optimization (2026-10-22): `MaterialsViewModel` / `MaterialAccess` coalesce reads,
reconcile one detail after mutations and patch loaded pages for same-folder changes.
Folder moves/create/delete reload page 1 to preserve API order/membership. MaterialModels
shares direct grouped/page/detail projections; MaterialRepository no longer serializes DTOs
through JSON. Attachment sheets are lazy, retry failed reads and use destructive confirmation.

Settings refresh (2026-10-22): `SettingsGroup`, in-group `SettingsNavRow` and dividers
compose the shared student/assistant SettingsScreen. Display and home preferences use
compact SheetOverlay panels; callbacks to both scaffolds hide floating navigation while
open and restore it on dismissal/disposal. Search and panel state use rememberSaveable;
account actions filter individually. GlassTextField focus/cursor/selection use neutral
primary ink/white. SettingsAppearanceUiTest checks actual focus pixels and both-role flows.
