# Tapiz Student (Android)

Native Android app for **students** in the Tapiz LMS ecosystem. This is the
student client only — assistants/managers get a separate app later. Built with
**Kotlin + Jetpack Compose**, in a **Soft / iOS** design language (solid rounded
cards, hairline borders, a floating pill nav bar, a faint primary edge-glow) that
is deliberately a different look from the Tapiz web LMS. Design rules live in
[`CLAUDE.md`](CLAUDE.md) — follow them when adding screens.

It talks to the public Tapiz REST API at **`https://api.tapiz.site/api`**.

## Features

- **Auth** — login, register (institution cascade + auto-email), optional 2FA
  challenge, password change + reset (deep link), JWT in DataStore.
- **Dashboard** — attendance ring, quick actions (Skener / Moji poeni / Predmeti
  / Prisustvo), week strip + month calendar marked from real attendance, agenda,
  enrolled subjects, latest news. Command-palette **search** from the top bar.
- **Subjects** — enrolled + self-enrollable lists; subject detail with attendance
  summary, **Termini** (filterable by session type / status, real recorded
  date-time), materials (download via FileProvider), quizzes, office hours.
- **Moji poeni** — score sheets per subject (read-only, server-computed cells).
- **Attendance** — per-subject overview + **QR check-in** (CameraX + ML Kit).
- **Notifications** — bottom-sheet overlay with unread badge + mark-read.
- **Profile & settings** — inline profile edit, 2FA/TOTP/deactivate, theme,
  "O aplikaciji" (about + what's new).

## Tech stack

| Concern | Choice |
|---|---|
| UI | Jetpack Compose, Material3, custom glass components |
| DI | Hilt |
| Networking | Retrofit + OkHttp + kotlinx.serialization |
| Persistence | DataStore (token + cached display name) |
| Camera / QR | CameraX + ML Kit Barcode Scanning |
| Min / Target SDK | 26 / 35 |

## Project layout

```
app/src/main/java/site/tapiz/student/
├─ core/            Outcome<T> result wrapper, error mapping, DI (NetworkModule)
├─ data/
│  ├─ local/        TokenStore (DataStore)
│  ├─ model/        kotlinx.serialization DTOs mirroring the REST API
│  ├─ remote/       TapizApi (Retrofit), AuthInterceptor
│  └─ repository/   AuthRepository, StudentRepository
└─ ui/
   ├─ theme/        Color / Type / Theme (indigo→violet gradient)
   ├─ components/   GradientBackground, GlassCard, GlassButton, GlassTextField …
   ├─ auth/         Login + Register + AuthViewModel
   ├─ home/         Home tab
   ├─ subjects/     Subjects list + Subject detail (materials/attendance)
   ├─ attendance/   Attendance tab + QR ScanScreen + ScanViewModel + QrAnalyzer
   ├─ profile/      Profile tab
   └─ navigation/   Routes, GlassBottomBar, MainScaffold, RootNavigation
```

## API endpoints used

All under `https://api.tapiz.site/api`, authenticated with `Authorization: Bearer <jwt>`.

| Feature | Endpoint |
|---|---|
| Login | `POST /auth/login` |
| Register | `POST /auth/register` |
| 2FA | `POST /auth/verify-2fa` |
| Refresh token | `POST /auth/refresh` |
| Profile | `GET /auth/student-profile` |
| Enrolled subjects | `GET /subjects/enrolled` |
| Browsable subjects | `GET /subjects/browsable` |
| Self-enroll | `POST /subjects/{id}/self-enroll` |
| Sessions | `GET /sessions/student?subjectId=` |
| Materials | `GET /materials/subject/{subjectId}/grouped` |
| Attendance summary | `GET /attendance/my?subjectId=` |
| QR check-in | `POST /attendance/scan` |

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
with `ANDROID_HOME` pointing at an SDK that has platform 35.

```bash
# from the project root
./gradlew assembleDebug      # build the debug APK
./gradlew installDebug       # install on a connected device/emulator
```

Open in Android Studio and hit **Run** for the easiest path. The API base URL is
configured via `buildConfigField` in `app/build.gradle.kts`
(`API_BASE_URL = "https://api.tapiz.site/api/"`); change it there to point at a
local/staging API.

## Not yet built (next iterations)

- Notifications, news, todos, office hours, forms/quizzes (the API already
  exposes these — see `/notifications`, `/news`, `/todos`, `/office-hours`, `/forms`).
- Attachment download to device storage (the streaming endpoint is wired in
  `TapizApi.downloadAttachment` but not surfaced in the UI yet).
- Password reset / change password screens (endpoints exist).
- A separate **assistant** app.
