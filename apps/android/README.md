# Tapiz LMS (Android)

Role-aware native Android client for **students and assistants** in the Tapiz LMS
ecosystem. Built with **Kotlin + Jetpack Compose**, Hilt, Retrofit and
kotlinx.serialization. The app uses the Ink & Ember design language; detailed
implementation rules live in [`CLAUDE.md`](CLAUDE.md).

Debug and release builds default to production at
**`https://tapiz-api-prod.vercel.app/api/`**. Override it with the Gradle property
`-PapiBaseUrl=...`.

## Features

- **Auth** — login, register (institution cascade + auto-email), optional 2FA
  challenge, password change + reset (deep link), JWT in DataStore.
- **Dashboard** — neutral web styling, three pinned role-specific shortcuts and a searchable
  **All tools** catalog. Home sections can be shown/hidden in Settings. The assistant keeps
  live QR controls and key metrics; detailed report tables are optional.
- **My week** (student) — unified seven-day agenda from the existing web API: teaching, quizzes,
  forms, practical deadlines, exams and office-hours bookings. Native destinations open the
  matching subject tab or native practical/exam flow.
- **Subjects** — enrolled + self-enrollable lists; subject detail with attendance
  summary, **Termini** (filterable by session type / status, real recorded
  date-time), materials (download via FileProvider), quizzes with native attempt history/released feedback, office hours.
- **Moji poeni** — readable score sheets with server-computed cells, web-matched display summaries
  and pass thresholds; teacher formula results are never added to their inputs again.
- **Asistentski poeni** — izmena postojećih ćelija studenta direktno iz roster
  overlaya; formule i zaključane tabele ostaju read-only.
- **Attendance** — per-subject overview + **QR check-in** (CameraX + ML Kit).
- **Learning** — exam registration/conflicts, personal and published flashcards, revocable public
  links for personal sets (create/copy/renew/revoke), syllabus with linked material descriptions and all attachments,
  team, academic calendar and study overview. Heavy editors and transcript PDF stay on the web.
- **Assistant teams** — create/rename/delete teams, inspect member indices, search and bulk-add
  unassigned enrolled students, remove members with confirmation. Available from subject details
  and the pinnable Teams tool. Large team grading tables and randomization stay on the web.
- **Posts, materials and practical work** — full content/polls, assistant editing, bounded
  file uploads, student submissions and assistant grading.
- **Notifications** — bottom-sheet inbox, unread badge and native destinations; category/channel
  preferences with a persistent Save action, unsaved draft indication and independent snooze.
- **Sign-ins and devices** — shared settings entry for both roles, active/current devices,
  individual or bulk sign-out with confirmation and sign-in history. Search locally; read live
  state on opening/resume, with no disk activity cache. Ending this device clears local login data.
- **Profile & settings** — inline profile edit, bound 2FA/TOTP/recovery and searchable grouped
  settings for both roles. Theme/language stay directly accessible; compact spacing, high contrast
  and home customization use compact panels. Shared fields use neutral focus in both themes.
  "O aplikaciji" shows identity and build information.

## Tech stack

| Concern | Choice |
|---|---|
| UI | Jetpack Compose, Material3, Ink & Ember solid surfaces (`Glass*` class names are historical) |
| DI | Hilt |
| Networking | Retrofit + OkHttp + kotlinx.serialization |
| Persistence | DataStore (token + cached display name) |
| Camera / QR | CameraX + ML Kit Barcode Scanning |
| Min / Target SDK | 26 / 36 |

## Project layout

```
app/src/main/java/rs/tapizlabs/lms/
├─ core/            Outcome<T> result wrapper, error mapping, DI (NetworkModule)
├─ data/
│  ├─ local/        TokenStore (DataStore)
│  ├─ model/        kotlinx.serialization DTOs mirroring the REST API
│  ├─ remote/       TapizApi (Retrofit), AuthInterceptor
│  └─ repository/   AuthRepository, StudentRepository
└─ ui/
   ├─ theme/        LMS web palette, bundled Inter, editorial headings
   ├─ components/   GlassCard, ContentCard, NavigationCard/Tile, MetadataRow, shared controls …
   ├─ auth/         Login + Register + AuthViewModel
   ├─ home/         Home tab
   ├─ subjects/     Subjects list + Subject detail (materials/attendance)
   ├─ attendance/   Attendance tab + QR ScanScreen + ScanViewModel + QrAnalyzer
   ├─ profile/      Profile tab
   └─ navigation/   Routes, GlassBottomBar, MainScaffold, RootNavigation
```

## API coverage

All calls use the `/api` base and Bearer authentication. Most supported
operations come from the generated `:sdk-android` client; only the deliberate
fallback surface listed in [`MAP.md`](MAP.md) remains hand-written. The filtered
Android OpenAPI document and generated README are the endpoint-level source of
truth, so this file does not duplicate an inevitably incomplete route table.

> The data models are intentionally tolerant (`ignoreUnknownKeys`, optional
> fields) so additive API changes don't break deserialization. If a response
> shape differs from what's modeled in `data/model/`, adjust the corresponding
> DTO — those are the only files coupled to the API contract.

### Register notes

The API requires a faculty email (`@…ac.rs` / `@…edu.rs`), `indexNumber`,
`enrollmentYear`, and a `smer` (or `studyProgramId`). Self-registered accounts
are typically **approved by an assistant/faculty** before first login.

### QR payload

The scanner accepts a QR encoding `{"sessionId": <int>, "token": "<string>"}`
(or a `sessionId:token` plain-text fallback) and submits it to `/attendance/scan`.
If the real assistant app encodes the QR differently, update `ScanViewModel.parse()`.

## Build & run

Requires Android Studio (Ladybug or newer) with the Android SDK, or a CLI setup
with `ANDROID_HOME` pointing at an SDK that has platform 36.

```bash
# from the project root
./gradlew assembleDebug      # build the debug APK
./gradlew installDebug       # install on a connected device/emulator
```

Open in Android Studio and hit **Run** for the easiest path. The API base URL is
configured via `buildConfigField` in `app/build.gradle.kts`
(`API_BASE_URL` in `app/build.gradle.kts`). For the Android emulator, point it at
the local API with `-PapiBaseUrl=http://10.0.2.2:3001/api/`.

## Scope boundary

The app covers student and assistant workflows. Heavy authoring/reporting flows
such as quiz/form builders, the full scoresheet editor and PDF reports remain
web-first by design; the Android client exposes the supported read-only or
response flows.

## Release delivery

Keep only the latest signed `tapiz-lms-<version>.aab` directly on Desktop. Store QA
reports and screenshots under `../../../_local/artifacts/android-releases/lms/<version>/qa/`;
move previous release packages into the matching version folder. Preserve existing
files and unrelated Desktop documents. Signing files remain local and gitignored.
