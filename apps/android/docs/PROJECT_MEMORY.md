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

UI is a deliberately distinct **Apple Liquid Glass-inspired** look (`GlassCard`/`GlassButton`/`GlassTextField` in `ui/components/`), NOT the Tapiz web LMS style. Content stays restrained while the floating navbar carries the strongest glass treatment through layered translucency, directional highlights and a subtle Tapiz tint. There is no Haze dependency.

API: `https://api.tapiz.site/api` (the [[project-tapiz-ecosystem]] `tapiz-rest-api`, Hono). Auth = single JWT in `Authorization: Bearer`, login returns `{token, role, firstName, lastName, twoFactorRequired?}`; only `role == "student"` is allowed in. MVP slice: auth (login/register/2FA/refresh/profile), subjects (enrolled/browsable/self-enroll), materials (grouped per subject), attendance (`/my` + QR `/scan`), sessions. DTOs in `data/model/` are the only API-coupled files (tolerant: ignoreUnknownKeys + optional fields).

GitHub: `github.com/owlCoder/tapiz-lms-student-android` (private). Build verified on-device (Android 16, model 2510DPC44G) via adb; toolchain = Temurin JDK 17 in `~/jdks/`, Android cmdline-tools at `/opt/homebrew/share/android-commandlinetools` (no sudo). Build cmd: set JAVA_HOME + ANDROID_HOME, `./gradlew assembleDebug`.

Design: light + pitch-black dark theme via `AppColors` (LocalTapizColors), Tapiz cyan (`#1496B3`) primary + lime accent. Floating glass nav bar (Home/Predmeti/Prisustvo/Postavke — Profil moved to top-bar avatar). Has: dashboard (week strip + month calendar w/ per-day attendance), skeleton loaders, press/tab animations, theme persisted (ThemeStore DataStore), changelog, in-memory TTL cache (StudentRepository).

The UI polish pass was verified on-device in light/dark themes, including the QR scanner. Haze was removed after inconsistent rendering and nested-effect crashes on the test device; the current deterministic material avoids runtime blur failures and keeps list performance smooth. See ROADMAP.md for remaining student features (notifications/news/attachment download/password reset/forms/office-hours). Assistant app still planned separately.
