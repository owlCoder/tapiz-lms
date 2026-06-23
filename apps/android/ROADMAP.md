# Tapiz LMS Student — Roadmap

Status of the student Android client and what's left to build. The API base is
`https://api.tapiz.site/api`; endpoints below already exist on `tapiz-rest-api`
unless noted.

## ✅ Done

- **Auth** — login, register, 2FA challenge, token refresh; JWT persisted in DataStore; student-only gate.
- **Dashboard (Home)** — greeting header (notifications + avatar), quick shortcuts, week strip + expandable **month calendar** with per-day attendance (Prisutan/Izostao), enrolled subjects.
- **Subjects** — enrolled + self-enrollable lists, summary stat cards, subject detail (materials list, attendance summary).
- **Attendance** — per-subject overview with progress bars; **QR check-in** (CameraX + ML Kit) → `POST /attendance/scan`.
- **Profile** — student profile (email/name/group/created), logout.
- **Settings** — light / dark (pitch-black) / auto **theme** (persisted), changelog screen, about.
- **Design system** — `AppColors` semantic light/dark palette, restrained translucent cards, custom Liquid Glass-style floating navbar, press-scale animations, skeleton loaders, animated tab + screen transitions, Tapiz cyan brand + lime accent.
- **Caching** — in-memory TTL cache in the repository layer so navigating/reopening screens doesn't re-hit the API on every visit.

## 🧩 Auth polish (done)

- **Register rework** — matches web: university → faculty → study-program cascade
  (`/institutions/...` public lookups) + **auto-generated institutional email**
  (`prezime.smerINDEX.godina@uns.ac.rs`, overridable). `RegisterViewModel` owns the
  orchestration; `GlassDropdown` DS select; `EmailGenerator` util.

## 🎨 Design language

**Soft / iOS** (decided 2026-06-20). Solid rounded cards, hairline borders, soft
low elevation; floating pill nav bar (solid, no blur). Liquid-glass was tried and
rejected (translucent bar drowned into content; `RenderEffect` blur removed).
Component names keep the `Glass*` prefix but are no longer glass. Build new screens
in this language: `GlassCard` for surfaces, `SectionHeader`, `PageHeader`,
`StatusChip`, skeleton loaders, `EmptyState`/`ErrorState` from `ui/components`.

## 🔜 Next (high value, endpoints exist)

- [x] **Notifications screen** — `GET /notifications?page&limit` (paged), `GET
  /notifications/unread-count` → `{count}`, `POST /notifications/read-all`, `PATCH
  /notifications/:id/read`. Bell opens the screen; unread badge from real data.
- [x] **News / announcements** — `GET /news/public` (ecosystem news; student-
  facing public endpoint, NOT `/news` which is super_admin-only). "Novosti"
  section on the dashboard (latest post preview) → full News screen.
- [x] **Material attachment download** — `GET /materials/attachments/{id}/download`; per-attachment rows in subject detail, stream → save to app external files → open via FileProvider; per-row spinner + toast.
- [x] **Password reset** — `POST /auth/request-password-reset` (sends `app:true`)
  + `POST /auth/confirm-password-reset`; "Zaboravljena lozinka?" on Login. The
  reset email links to a **deep link** (`tapizstudent://reset-password?token=`)
  that opens the in-app confirm form with the token pre-filled (backend honours
  `app` flag → `APP_RESET_URL`). Manual "Imam kod" step still available.
- [x] **Change password** — `POST /auth/change-password` from Settings → Sigurnost.
- [x] **Sessions detail** — "Termini" section in subject detail (`GET
  /sessions/student`): session number, type · title, date.
- [x] **Office hours** — `GET /office-hours/subject/:id` slots + `/my-bookings`;
  "Konsultacije" section in subject detail with book/cancel (`POST`/`DELETE
  /slots/:id/book`); booked/full states, per-row spinner + toast.

## 🟡 Later (forms and richer UX)

- [x] **Quizzes** — `GET /knowledge/quizzes/subject/:id` (list), `POST
  /:quizId/start` (attempt + questions + draft), `PATCH /attempts/:id/draft`
  (debounced autosave), `POST /attempts/:id/submit`, result inline. "Kvizovi"
  section in subject detail → QuizAttemptScreen (single/multiple/truefalse,
  answered counter, per-question result breakdown).
- [x] **Edit profile** — `PATCH /auth/student-profile`; inline edit (Izmeni) on
  Profile for ime/prezime/grupa with save/cancel, toast on success.
- [x] **2FA management** — `GET /auth/2fa-status`, `/toggle-2fa`, TOTP
  `init`/`confirm`; Settings → "2FA i nalog" (SecurityScreen): email-2FA switch,
  TOTP setup (secret + recovery codes + confirm).
- [x] **Deactivate account** — `POST /auth/deactivate-student-account`;
  password-confirmed "Opasna zona" on SecurityScreen → logout.
- [x] **Search** — command-palette overlay (`SearchOverlay`) from the Home top
  bar; debounced client-side filtering of cached subjects + materials over a
  blurred backdrop. No dedicated student endpoint.
- [x] **Pull-to-refresh** on Home, Subjects, Attendance, Notifications, News
  (Material3 PullToRefreshBox; cache-bypassing refresh).

## 🆕 Polish pass (2026-06-21)

- [x] **Moji poeni** — score sheets per subject (read-only, server-computed
  cells); `GET /score-sheets/student/{subjects,sheet}`.
- [x] **Izmena poena studenta (asistent)** — postojeći overlay omogućava izmenu
  postojećih neformulskih kolona; zaključane tabele i formule ostaju read-only.
- [x] **Attendance correctness** — calendar markers, Home agenda and subject
  **Termini** all derive from real attendance `recordedAt` + `sessionType` (there
  is no scheduled "date" in the LMS). Termini are filterable by type / status.
- [x] **Dashboard graphics** — animated attendance ring + 2×2 quick actions.
- [x] **Search** + **Notifications** as blurred overlays (command palette /
  bottom-sheet) instead of full routes.
- [x] **Quiz fix** — fractional question `points` (Double) no longer crash JSON.
- [x] **About screen** — "O aplikaciji" (identity + build info + what's new).
- [x] **Profile caching** — re-opening Profile no longer re-hits the API.
- [x] **Adaptive launcher icon** — centred brand "T" + cyan bg + monochrome layer.
- [x] **Design polish** — Soft/iOS calendar selection (tinted, no border), neutral
  light canvas with a smooth primary edge-glow, **flat pitch-black dark** (no
  glow — it bands on pure black), icon-led empty states.

## ⏳ Remaining (optional)

- Nothing blocking. Nice-to-haves: real-time notification push (FCM); sourcing the
  changelog from the API instead of in-app; richer offline cache.

## 🐞 Known issues / tech debt

- **Notification badge** comes from `/notifications/unread-count` (refreshed on tab change + when the notifications sheet closes); real-time push is not implemented.
- **Cache invalidation** is local-only (TTL + on mutation/resume + pull-to-refresh). A check-in recorded by an assistant on another device won't appear until the TTL expires, the screen resumes, or the user pulls to refresh.
- **Changelog** content is hard-coded in `AboutScreen` (intentional for now — see CLAUDE.md / user decision).
- **Deep-link reset** uses a custom scheme (`tapizstudent://`); requires `APP_RESET_URL` set on the backend in prod (defaults to the scheme).

## Architecture notes

- `data/model` are the only files coupled to the API contract (tolerant: `ignoreUnknownKeys`, optional fields). Adjust there if a response shape differs.
- `StudentProfileDto` from the API returns only `email/firstName/lastName/grupa/createdAt` — no index/smer/faculty.
- Theme is driven by `ThemeViewModel` + `ThemeStore` (DataStore) and provided via `LocalTapizColors`; screens read `AppColors.*`.
- A separate **assistant** app is planned later; this repo is student-only.

## Student screen reference

The Android app mirrors the screens available to the `student` role in
`tapiz-reactjs-ui`. Use its protected student routes in
`src/app/routing/AppRoutes.tsx` and implementations under `src/pages/student/`
as the source of truth when planning Android screens. Do not infer student
features from shared feature folders: **to-dos are assistant-only** and are out
of scope for this app.
