---
name: project-tapiz-student-android
description: "Tapiz Student Android app — native Kotlin/Compose student client for the LMS, iOS glass UI"
metadata: 
  node_type: memory
  type: project
  originSessionId: bf090676-8feb-4a95-87d9-ff4167b8a4f8
---

`tapiz-lms-student-android` (under `/Users/danijel/Desktop/tapiz/`) — native Android **student-only** client for the Tapiz LMS. Started 2026-06-20. Separate app from the planned assistant app.

Stack: Kotlin + Jetpack Compose (Material3), Hilt, Retrofit+OkHttp+kotlinx.serialization, DataStore (JWT), CameraX+ML Kit (QR check-in). namespace/applicationId `site.tapiz.student`, minSdk 26 / targetSdk 35. Gradle 8.10.2 wrapper committed (no local Android SDK on this machine — build in Android Studio).

UI design language is **Soft / iOS** (chosen 2026-06-20 after a liquid-glass attempt was rejected — translucent navbar "drowned" into content, real `RenderEffect` backdrop blur added complexity for little gain). Surfaces (`GlassCard`/`GlassSurface`/`GlassButton` in `ui/components/` — names kept, no longer "glass") are **solid, rounded, hairline-bordered with a soft low elevation**; the nav bar stays a **floating pill** but solid (no blur/specular). Flat canvas (no mesh blobs). All blur/specular/sheen/status-scrim code and the temporary on-device style switcher were removed. There is no Haze dependency.

API: `https://api.tapiz.site/api` (the [[project-tapiz-ecosystem]] `tapiz-rest-api`, Hono). Auth = single JWT in `Authorization: Bearer`, login returns `{token, role, firstName, lastName, twoFactorRequired?}`; only `role == "student"` is allowed in. MVP slice: auth (login/register/2FA/refresh/profile), subjects (enrolled/browsable/self-enroll), materials (grouped per subject), attendance (`/my` + QR `/scan`), sessions. DTOs in `data/model/` are the only API-coupled files (tolerant: ignoreUnknownKeys + optional fields).

GitHub: `github.com/owlCoder/tapiz-lms-student-android` (private). Now developed on **Windows** (D:\data\tapiz\tapiz-lms-student-android), full toolchain present: Microsoft JDK 17, Android SDK android-35 + build-tools 35, adb, Gradle 8.10.2 wrapper. Same test device (Android 16, model 2510DPC44G) over adb. **Windows build gotcha:** `ANDROID_HOME` / backslash `sdk.dir` break Gradle with `IOException: syntax is incorrect`; fix = forward-slash `sdk.dir=C\:/Users/.../Android/Sdk` in `local.properties` and run `env -u ANDROID_HOME ./gradlew assembleDebug`. Screenshot via `MSYS_NO_PATHCONV=1 adb shell screencap -p /sdcard/x.png` then pull to a `D:/...` path.

Design: light + pitch-black dark theme via `AppColors` (LocalTapizColors), Tapiz cyan (`#1496B3`) primary. Floating frosted pill nav bar (Home/Predmeti/Prisustvo/Postavke — Profil moved to top-bar avatar) and frosted sticky dashboard headers shared across student/assistant roles. Has: student dashboard (week strip + month calendar w/ per-day attendance), assistant dashboard, editable existing score cells from the student roster overlay, skeleton loaders, press/tab animations, theme persisted (ThemeStore DataStore), changelog, and in-memory TTL caches.

Feature-complete vs. the original roadmap (as of 2026-06-21): notifications (list + unread badge + mark read), ecosystem news (Home section + screen), material attachment download (FileProvider), change/reset password (reset via **deep link** `tapizstudent://reset-password` — backend honours `app:true` → `APP_RESET_URL`), office hours (book/cancel in subject detail), quizzes (start/draft/submit/result), edit profile, 2FA + TOTP + deactivate (SecurityScreen), sessions ("Termini"), pull-to-refresh on all list screens, and a register rework (institution cascade + auto-generated email matching the web). Buttons always pair an icon with the label; loading shows a small spinner + label. Only **Search** remains (optional, client-side). Assistant app still planned separately. See ROADMAP.md.
