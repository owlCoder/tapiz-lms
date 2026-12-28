# Changelog

All notable changes to Tapiz LMS are documented in this file.

Versions follow the ecosystem `M.DDMMYY[.N]-{w|a}` scheme (see the workspace root
`CLAUDE.md`), not semver. `-w` marks a web release, `-a` an Android release. The
user-facing subset of each entry is mirrored in `apps/web/public/changelog.json`,
which drives the in-app changelog page and the "What's New" modal.

## [Unreleased]

### Removed

- The university mail client: the Mail pages and menu entries, the `/mailbox` API routes and
  the mailbox service. Email that Tapiz sends (verification codes, password reset,
  notifications) is unaffected. No database is touched.

## [2.261226-w] - 2026-12-26

### Added

- Tapiz LMS is open source under AGPL-3.0: LICENSE, NOTICE, contributing and security notes,
  and a README with screenshots.

### Changed

- New visual language across the public pages and the signed-in product, including a redesigned
  score table with a class average row and a redesigned search.
- "Faculty manager" is now called "Faculty coordinator". The stored role value is unchanged.
- Sign-in is the first page; "About" stays public.

### Removed

- Plans, licences, invoices and billing, together with the billing, dunning and licence-expiry
  scheduled workflows. Database tables are left in place; no data is deleted.
- The sales page at `/integration`, which now leads to "About".

## [2.091226-w] - 2026-12-09

### Changed

- Removed the session lock screen, inactivity timers and the automatic-lock setting for all web roles.
- Removed the local token-expiry lock; API authentication and existing session refresh/revocation continue to govern session validity.

## [2.191126.1-w] - 2026-11-19

### Changed

- Subject metadata changes resolve owners, collaborators and enrolled students in one query,
  then invalidate their lists and the global catalog. Unrelated subject-list caches stay warm;
  unknown membership retains broad invalidation as a fallback. Membership changes clear the
  affected assistant's list. Multi-subject reorder uses one related-user query.
- Subject list cache misses share in-flight reads within an instance. Short-lived Valkey leases
  and atomic publish checks fence old fills after invalidation across instances; cache TTLs,
  DB fallback, authorization and refresh intervals are unchanged. Other cache namespaces retain
  their existing behavior.
- Notification badge reads snooze and unread keys with one MGET, fetching only missing values.
  Snooze changes invalidate both keys together; expiry and badge behavior are unchanged.
- What's New lazy-loads the SVG for the displayed slide, preserving all 20 historical slides
  and the carousel's navigation and dismissal behavior.
- API internal version: 15.1.41. Public contracts and SDK shapes are unchanged.

### Verification

- API build, typecheck and lint pass. Full API suite: 1480 passed, 12 optional checks skipped.
  Isolated local Valkey checks cover 40-read coalescing, user-key separation, invalidation
  from another instance, expired leases, failures, targeted audience invalidation and snooze behavior.
- Web build/typecheck/lint, locale/cycle audits, 283 unit tests and 15 browser scenarios pass.
- Main What's New chunk: 55485 → 7168 raw bytes; 6774 → 2104 gzip bytes (about 69% less).
  Cold login remains 67 JS files / 395 KiB gzip, without unrelated generated API clients.

## [2.191126-w] - 2026-11-19

### Changed

- Historical attendance realizations stop periodic reads once accepted scans are committed;
  live sessions keep the 10-second interval. An explicit refresh reloads the full term.
  Pending scans keep refreshing after session expiry until database records catch up.
- The notification bell polls the unread count; its full list is fetched and refreshed only
  while open. Export availability is checked on opening the export menu instead of every minute.
- Hand-written SDK adapters isolate generated clients per domain. Admin plan/license clients
  load on demand without changing public SDK method signatures or shared HTTP interceptors.

### Verification

- Web build/TypeScript, ESLint, locale/cycle audits and bundle budgets pass; 282 web
  tests and 19 SDK tests pass. SDK and design-system typechecks also pass.
- Fourteen browser scenarios cover five languages, language switching/offline recovery,
  student attendance and notification demand loading with a live unread badge.
- Cold login: 67 JS files, 1328 KiB raw, 395 KiB gzip (previously 1451 KiB raw,
  401 KiB gzip). Login audit rejects admin-plan/license, mailbox and exam-paper clients.

## [2.181126.1-w] - 2026-11-18

### Changed

- Content-hashed build assets use a one-year immutable browser cache. Missing asset
  URLs bypass the SPA rewrite so they cannot cache an HTML response as JavaScript.
- Only shared/offline translations load at startup. Routes and nested translated
  components load their namespaces through an i18next backend and React Suspense;
  language switches retain Serbian fallback and the latest selection wins.
- Mail IMAP sync pauses while the tab is hidden or offline, resumes when due on
  return, and prevents overlapping automatic/manual requests.

### Verification

- Web production build, lint, locale and dependency-cycle audits pass; 277 unit tests.
- Browser checks cover cold login in all five languages, language switching,
  navigation/reload, offline recovery, and student attendance across four viewports.

## [2.181126-w] - 2026-11-18

### Changed

- The web root redirects directly to sign-in; the landing-page source remains available.
- Maintenance mode, its global polling, access gate, announcements and admin controls
  were removed from the web/API and Android admin client. Both SDKs were regenerated.
- Existing data-retention jobs and news announcement categories are retained.

### Verification

- Web: production build, lint, 266 tests, locale and cycle audits pass. Browser check:
  root opens sign-in, no landing component and no maintenance requests over 70 seconds.
- API: typecheck, build, lint and 16 system-contract/health tests pass.
- Android admin: debug Kotlin compilation passes with the regenerated SDK.

## [2.261026-w] - 2026-10-26

### Fixed

- QR rotations allow a bounded 10-second overlap for frames already being scanned, without
  extending session expiry or revocation. Token-specific image caches prevent a delayed poll
  from replacing the current QR image. Projectors follow refreshed images from other screens.
- Student attendance counts distinct (type, number) terms, including repeat/parallel realizations,
  and uses the selected subject's current requirements, including zero allowed absences and the
  minimum exam percentage. Current streaks include missed held terms. Request failures no longer
  appear as healthy or empty attendance.
- Successful student scans invalidate attendance/session queries; the subject overview refreshes
  attendance every 15 seconds to pick up buffered writes and staff corrections.

### Changed

- Attendance is the first and default student subject tab. All subject destinations appear in a
  wrapping mobile grid, with keyboard navigation, instead of a hidden horizontal scroller.
- Attendance links and switching tabs/subjects retain the intended selection.

### Verification (2026-10-26)

- Web: 266 tests, six Playwright scenarios (320/390/768/1280px, subject switching, failure state),
  lint, TypeScript/build, locale audit and cycle audit passed. Mobile layout visually reviewed.
- API: 62 attendance/rotation/contract/total tests passed, including the real Lua paths on a
  disposable local Valkey; TypeScript/build passed. Live classroom cameras and production were
  not exercised, and no deployment or database migration was performed.
- The broader API suite has one existing failure in `knowledgePracticalContracts.test.ts:363`:
  it expects TypeScript-only targets for a contract already tagged for Android. Those contracts
  and that test are unchanged here.

## [2.211026-w] - 2026-10-21

### Changed

- Production runs on Aiven MySQL 8.4 (versioned Drizzle migrations, runtime user without DDL
  rights). The verified copy covers institutions, users, subjects, enrollments, score sheets with
  formulas, licenses and plans; everyone signs in again. The public address is
  tapizlms.vercel.app.
- Attendance terms: a term is (type, number) and every session is one realization of it.
  Statistics, absences, the matrix, reports, weekly trend, faculty analytics, the student
  summary and the session summary email count distinct terms; the heatmap expects each
  realization's share of the class. The per-term panel merges all realizations.
- Students' mobile bar: My points replaces My week.

### Added

- Pinned pages and home layout are stored on the account (`user_personalization`).
- Assistants choose the inactivity lock (5 min to 8 h, `assistants.idle_lock_minutes`).
- Renaming a score sheet from the workspace header or by double-clicking its tab.
- Empty states on the per-term attendance tab.

### Fixed

- Dialog and panel header icons: `tapiz-icon-tile` owns the glyph color, so muted icon classes
  no longer put grey on the ink tile.
- The landing page no longer links to retired ecosystem products.

## [2.140826-w] - 2026-08-14

### Added

- Faculty work calendar with configurable categories, semester and exam-period
  views, reusable yearly templates, CSV transfer, print-ready PDF export and
  role-appropriate controls.
- Exam-paper assembly with question search, fixed variants, answer packages and
  coverage checks across outcomes, topics and difficulty.
- Faculty content taxonomy and cross-product collections for documents,
  presentations, forms, activities and assessments, plus a clearer integration
  status catalog.

### Changed

- Tapiz Docs and Tapiz Decks keep the current document and subject on smaller
  screens, provide responsive editing, and use local export services in local
  development.
- Upgrade, empty-state, service-status and calendar surfaces now follow the LMS
  design system and use clearer, user-facing Serbian terminology.

### Fixed

- Imported Tapiz Docs files now show embedded images with an explicit loading
  state and visually separated pages.
- Slides can be copied between decks, duplication uses the application shortcut,
  and browser resize no longer returns Docs or Decks to their start screens.
- Subject selection persists after refresh, content collections update after
  creation, and exam-period views no longer include unrelated empty dates.

## [2.110826.2-w] - 2026-08-11

### Added

- Course planning workspace with a visual structure map, explicit prerequisite
  paths and diagnostics for inaccessible or disconnected content.
- Draft simulation for availability windows and workload estimates, with an
  exact change preview and guarded publishing flow.
- Weekly student workload planner that compares the current and proposed plan
  and flags clustered deadlines and overloaded weeks.

## [2.110826-w] - 2026-08-11

### Added

- Course insights dashboard for detecting activity drop-off, difficult quiz
  signals and deadline pressure from real course data.
- Question-quality analytics with difficulty, discrimination and distractor
  evidence, including explicit insufficient-sample states.
- Read-only student preview for simulating course visibility by student, group,
  study program and date without changing real enrolments or content.

### Changed

- Resource booking now uses a searchable, filterable workspace designed for
  large room and equipment inventories, with a clearer day timeline.
- Initial loading, theme prepaint, public-page styling, dashboards and the new
  analytics surfaces received a broad visual and localization pass.
- Settings tabs now update in place without remounting the complete route.

### Fixed

- Public status, legal, changelog and news routes load their own lazy style
  bundle after the global CSS optimization.
- Query-parameter navigation no longer resets the page-level loading scope.

## [2.090826-w] - 2026-08-09

### Added

- Public service-status view backed by a contract-first health snapshot for the
  LMS, database, mail, storage, PDF and Excel dependencies. Partial dependency
  failures are shown as degraded operation rather than a full LMS outage.
- Cross-subject seven-day agenda for teaching, assessment, form, exam and
  office-hours deadlines, with structured internal notification targets.
- Passkey sign-in, sign-in history and self-service active-session revocation.

### Changed

- Scoresheets now use a full-height workspace with command bar, grid, sheet
  tabs, status bar and true fullscreen mode.
- Tapiz Docs and Decks gained broader built-in templates and more consistent
  editor/presentation workflows.
- Subject templates can selectively roll content into a new academic year and
  move relative deadlines after a preview.

### Fixed

- Shared presentations now preserve their intended access and playback flow.
- Authentication state no longer races across two open browser tabs during
  login/refresh synchronization.

## [2.300726-w] - 2026-07-30

### Changed

- Refreshed the public landing experience and shared subject-material views.
- Standardized dialog actions and corrected flashcard labels across locales.

## [2.260726-w] - 2026-07-26

First major-2 release. Adds scheduling as a first-class part of the product:
timetables, personal teaching weeks, and resource booking, alongside Tapiz Decks.

### Added

- **Weekly class timetables** (`apps/api` `timetable` domain, `apps/web`
  `features/timetable`). Automatic generation via a HiGHS MILP solver that
  places classes against room capacity, teacher availability and student-group
  structure. Draft to published versioning, with publishing auto-archiving the
  previous published version. Locked entries are carried over when a version is
  regenerated, so manual placements survive a re-solve. Change requests let
  assistants ask for a slot to move. PDF export per version.
- **Personal timetable for assistants** (`pages/assistant/nastava/MyTimetablePage.tsx`).
  Opens on the current academic year across every program the assistant teaches
  in, with no filtering required first; manual filters are an override, not a
  gate. PDF export is offered only when every visible entry belongs to a single
  published version, so the export is unambiguous.
- **Tapiz Decks** (`features/slides`, `apps/api` deck endpoints). Slide editor
  on a fixed 1920x1080 deck-unit canvas scaled by a single CSS transform, so
  positions stay 1:1 for PDF export. Text, shape and image elements, filmstrip
  reordering, multi-select, zoom with middle-click panning, and a full-screen
  presentation mode with keyboard and scroll navigation. Campus plan.
- **Resource booking** split into rooms (with fixed inventory) and standalone
  equipment, on a shared timeline with an approval workflow.
- **Scoresheet release control**: per-column student visibility, plus a
  scheduled release time for when results become visible.
- **Pinned announcements** on subject post feeds.
- **Reusable post templates** per assistant.
- **Ungraded practice mode** for quizzes.
- **Notification snooze** for students.
- **Cross-department analytics** and a faculty-manager cost dashboard.
- `PATCH /faculty-manager/study-programs/:id` for study-program updates.
- Subject to study-program linking.

### Changed

- Product tour rebuilt on real role-based component demos instead of static
  mockups.
- Faculty-manager surfaces brought onto the shared authenticated-page
  composition: consistent cards, empty states, destructive-action styling and
  page padding; inventory, equipment and study-program lists moved to compact
  card grids.
- Knowledge, materials and calendar unified on one card style.
- Android app and the generated Kotlin SDK synced with the timetable and
  booking endpoints.
- The plan feature gate now returns a structured `FEATURE_NOT_IN_PLAN` error,
  so the UI can explain which plan is required instead of showing a generic
  failure.
- Landing page gains a suite section covering Tapiz Forms, Docs and Decks.
- Campus plan pricing copy rewritten from an inventory-style feature list into
  product copy, led by automatic timetabling and unlimited subjects.
- Arbitrary font sizes migrated to the canonical scale tokens, so the
  accessibility font-scale setting applies to them.
- Em dashes removed from Android UI copy in both locales.

### Fixed

- Unload-time keepalive writes no longer fail silently with a 401 against an
  expired token, which could drop the last edits when closing a tab.
- Faculty-scoping gaps closed in timetable and resource booking; org-context
  names now resolve correctly.
- Pinned posts use the real `Pin`/`PinOff` icons rather than a substitute glyph.

### Removed

- `features/slides/components/ElementInspector.tsx` (336 lines): shipped with
  Decks but never mounted; superseded by the toolbar-based inspector.
- `features/landing/components/primitives/EditorialRow.tsx`: folded back into
  `FeaturesSection`, which was its only consumer.
- `pricing.calculator` locale copy across all 5 locales: the `PlanCalculator`
  component it belonged to was deleted earlier, leaving copy that rendered
  nowhere.
- `scripts/gen-map.mjs`: retired in favour of the published `claude-mapper` CLI.
