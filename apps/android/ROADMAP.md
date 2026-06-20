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
- **Design system** — `AppColors` semantic light/dark palette, press-scale animations, skeleton loaders, animated tab + screen transitions, Tapiz cyan brand + lime accent.
- **Caching** — in-memory TTL cache in the repository layer so navigating/reopening screens doesn't re-hit the API on every visit.

## 🔜 Next (high value, endpoints exist)

- [ ] **Notifications screen** — `GET /notifications` (bell in the top bar is wired but opens nothing yet); show unread count badge from real data.
- [ ] **News / announcements** — `GET /news` feed on the dashboard or its own tab.
- [ ] **Material attachment download** — `GET /materials/attachments/{id}/download` (Retrofit method exists, not surfaced in UI); save to device + open.
- [ ] **Password reset** — `POST /auth/request-password-reset` + `POST /auth/confirm-password-reset` (UI screens missing).
- [ ] **Change password** — `POST /auth/change-password` from Settings/Profile.
- [ ] **Sessions detail** — richer session view per subject (`GET /sessions/student`), session type/date/title.
- [ ] **Office hours** — `GET /office-hours`, book/cancel a slot (`/slots/:id/book`).

## 🟡 Later (forms, todos, richer UX)

- [ ] **Forms / quizzes** — `GET /forms`, fill + submit responses, view results (`/:quizId/my-attempts`, `/:quizId/results`).
- [ ] **To-dos** — `GET /todos` personal task list.
- [ ] **Edit profile** — `PATCH /auth/student-profile` (name/group); currently read-only.
- [ ] **2FA management** — toggle + TOTP setup (`/auth/toggle-2fa`, `/auth/2fa/totp/init|confirm`).
- [ ] **Deactivate account** — `POST /auth/deactivate-student-account`.
- [ ] **Search** — across subjects/materials.
- [ ] **Pull-to-refresh** on list screens (currently refresh-on-resume only).

## 🐞 Known issues / tech debt

- **Nav-bar background blur** — the floating bar is a clean solid glass pill; a real frosted blur of the content behind it (haze 1.2.2 / RenderEffect) did **not** render on the test device and was removed. Revisit with Haze 2.x `blurEffect { }` API or a `graphicsLayer { renderEffect }` snapshot approach.
- **Notification count** is hard-coded to 0 until the notifications endpoint is wired.
- **Cache invalidation** is local-only (TTL + on mutation/resume). A check-in recorded by an assistant on another device won't appear until the TTL expires or the screen resumes.
- **Changelog** content is hard-coded in `ChangelogScreen`; consider sourcing it from a file or the API.
- **App launcher icon** is a simple vector "T"; replace with a proper designed adaptive icon.

## Architecture notes

- `data/model` are the only files coupled to the API contract (tolerant: `ignoreUnknownKeys`, optional fields). Adjust there if a response shape differs.
- `StudentProfileDto` from the API returns only `email/firstName/lastName/grupa/createdAt` — no index/smer/faculty.
- Theme is driven by `ThemeViewModel` + `ThemeStore` (DataStore) and provided via `LocalTapizColors`; screens read `AppColors.*`.
- A separate **assistant** app is planned later; this repo is student-only.
