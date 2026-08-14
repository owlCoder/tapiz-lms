# Migrations

Applied by hand against production. There is no migration-state table, so this
file is the record of what is and is not in prod.

Last verified against `pg-odp-ad-sistem` (prod) on **2026-08-14**. The catalog
check ran in an explicitly read-only transaction. The four 2026-08-13/14 feature
migrations below have not been applied to production; their 12 target tables and
the `btree_gist` extension are currently absent there. Existing prerequisite
tables (`assistants`, `exam_terms`, `faculties`, and `subjects`) are present.

| File | Prod status | Dev status |
| --- | --- | --- |
| `2026-07-26_pre_deploy_prod.sql` | applied | applied |
| `2026-07-26_timetable_deferred.sql` | **intentionally NOT applied** | applied (via `drizzle-kit push`) |
| `2026-07-27_autosave_bloat_tuning.sql` | applied | applied |
| `2026-07-27_exam_assigned_slot_at.sql` | applied | applied |
| `2026-07-28_attendance_summaries.sql` | applied 2026-07-28 | applied |
| `2026-07-28_drop_shared_seen_columns.sql` | applied 2026-07-28 (prod + dev) | applied 2026-07-28 |
| `2026-07-29_feature_batch.sql` | applied 2026-07-30 | applied 2026-07-29 (verified against dev 2026-07-29) |
| `2026-07-29_quiz_team_windows.sql` | applied 2026-07-30 | applied 2026-07-30 (verified) |
| `2026-07-29_subject_qr_rotate_interval.sql` | applied 2026-07-30 | applied 2026-07-30 (verified) |
| `2026-07-29_published_flashcard_sets.sql` | applied 2026-07-30 | applied 2026-07-30 (verified) |
| `2026-07-29_digest_cadence.sql` | applied 2026-07-30 | applied 2026-07-30 (verified) |
| `2026-07-30_sessions_last_opened_at.sql` | applied 2026-07-30 | applied 2026-07-30 (verified) |
| `2026-07-30_sessions_created_at_timestamptz.sql` | applied (already present, verified 2026-07-30) | applied 2026-07-30 (verified) |
| `2026-07-30_quiz_lockdown_mode.sql` | applied 2026-07-30 | applied 2026-07-30 (verified) |
| `2026-07-30_subjects_unique_code_year_smer.sql` | applied 2026-07-30 | applied 2026-07-30 (after merging dev subject 46 into 1; incl. dropping `subjects_name_code_year_unique`) |
| `2026-08-02_timetable_enable_prod.sql` | applied 2026-08-02 (verified) | already in place (no action; dev has all 13 tables + indexes) |
| `2026-08-09_api_lifecycle_data_quality.sql` | applied 2026-08-10 (verified; additive, row counts preserved) | applied 2026-08-09 (verified) |
| `2026-08-10_01_data_quality_remediation.sql` | applied 2026-08-11 (verified; additive, 2 empty tables) | applied |
| `2026-08-10_02_api_usage_center.sql` | applied 2026-08-11 (verified; additive, 3 empty tables) | applied |
| `2026-08-10_03_webhook_outbox.sql` | applied 2026-08-11 (verified; additive, 4 empty tables) | applied |
| `2026-08-10_04_sis_sync_center.sql` | applied 2026-08-11 (verified; additive, 5 empty tables) | applied |
| `2026-08-08_smart_notifications.sql` | applied 2026-08-08 | applied 2026-08-08 |
| `2026-08-08_post_template_subject_scope.sql` | applied 2026-08-08 | applied 2026-08-08 |
| `2026-08-08_refresh_token_sessions.sql` | applied 2026-08-08 | applied 2026-08-08 |
| `2026-08-11_course_design_workspace.sql` | applied 2026-08-11 (verified; additive, 0 initial rows) | applied 2026-08-11 (verified) |
| `2026-08-13_exam_paper_assembly.sql` | pending | applied 2026-08-13 (verified) |
| `2026-08-13_academic_release_calendars.sql` | pending | applied 2026-08-13 (verified); core calendar and release scheduling tables |
| `2026-08-14_academic_calendar_categories.sql` | pending; run after `2026-08-13_academic_release_calendars.sql` | equivalent schema applied to dev 2026-08-13 (verified); migration renamed to guarantee ordering |
| `2026-08-13_content_library.sql` | pending | applied 2026-08-13 (verified) |

## Prepared production batch 2026-08-14 (not applied)

Run these files manually in this exact order after taking the normal production
backup and preflight snapshot:

1. `2026-08-13_exam_paper_assembly.sql`
2. `2026-08-13_academic_release_calendars.sql`
3. `2026-08-14_academic_calendar_categories.sql`
4. `2026-08-13_content_library.sql`

The academic-calendar base migration installs `btree_gist`, which is required by
its overlap exclusion constraints and is not currently installed in production.
Every file is transactional and additive. The calendar files now use bounded
lock/statement timeouts and explicit prerequisite checks; the category follow-up
was moved to 2026-08-14 so filename ordering cannot place it before its base
table. This README records preparation only and must not be changed to “applied”
until post-deploy catalog and row-count verification succeeds.

## Applied production 2026-08-11: schema-alignment batch

The batch added data-quality remediation, API usage, webhook/outbox, SIS sync and
course-design storage: 15 tables, all initially empty. It also added the three
previously missing query indexes (`idx_ohs_starts`, `idx_score_cells_column`,
`idx_sessions_subject_created_at`) and aligned the existing `chairs.department_id`
foreign key with the Drizzle `ON DELETE CASCADE` declaration.

Before the write transaction, all eight historical unique-key candidates were
checked and had zero duplicates. A complete 107-table JSON snapshot was stored in
the local production-backup area. Postconditions confirmed all 15 new tables,
four remediation audit enum values, the new indexes and the FK action. Existing
table counts were identical before and after: 8,476 rows.

## Applied production 2026-08-08: notifications, rollover templates and active sessions

These three files were applied before or together with the corresponding deploy. They are all
additive/backward-compatible except for the one explicit refresh-token backfill described below;
none removes a token or a user row.

All three production files run inside one transaction with a bounded lock and statement timeout.
If a prerequisite, constraint, lock, or backfill check fails, PostgreSQL rolls the whole file
back and leaves the schema/data unchanged. They contain no `DROP`, `DELETE`, `TRUNCATE`, or
destructive `ALTER TABLE`; the refresh-token step only fills missing session metadata on legacy
rows, and the notification step only maps a possible NULL legacy category to `GENERAL`.
They were applied in this order during the deploy window: notifications, post-template scope, then
refresh-token sessions. Production verification confirmed the target schema and preserved row counts.

* **`2026-08-08_smart_notifications.sql` — gates smart notification delivery/preferences.**
  Existing notification rows receive the `GENERAL` default, so their list and bell behaviour stays
  unchanged. It adds optional structured internal targets plus the sparse `notification_preferences`
  table, whose missing rows mean enabled. CHECK constraints allow only the defined categories,
  channels, roles, and target types; targets are still authorized against the subject in the service.
  Apply it before shipping the new notification row mapper and preference endpoints.
* **`2026-08-08_post_template_subject_scope.sql` — gates subject-scoped templates used by semester
  rollover.** Existing `post_templates` keep `subject_id = NULL` and therefore retain legacy
  account-global semantics. The nullable FK and index are additive; new rollover copies make
  subject-scoped template rows only after the source subject authorization check succeeds.
* **`2026-08-08_refresh_token_sessions.sql` — gates active-session management.** It adds opaque
  rotation-family and safe client metadata columns to `refresh_tokens`, then backfills every legacy
  row with a random `family_id` and timestamps before making them NOT NULL. It never stores a raw
  token, JTI, hash, IP address, fingerprint, or location. The backfill writes existing rows, so run
  it in a normal maintenance window and do not ship the new repository selectors first.

## Applied 2026-08-02: `2026-08-02_timetable_enable_prod.sql`

**Applied to prod 2026-08-02.** Prod went 85 → 98 tables; all 13 timetable/booking
tables created with 41 indexes. Row counts on all 85 pre-existing tables were
captured before and compared after: **identical, no table lost a single row**
(8406 rows total, unchanged). A follow-up full comparison confirms prod now matches
the Drizzle schema with **zero missing tables and zero missing columns** — the
13-table gap that had been open since 2026-07-26 is closed.

**This replaces `2026-07-26_timetable_deferred.sql`, which must NOT be used.**

The timetable / rooms / resource-booking feature is no longer disabled: `AppRoutes.tsx`
now mounts the real `<FMTimetablePage />` / `<MyTimetablePage />` instead of the
`*Unavailable` placeholders, and `navConfig.ts` no longer carries `disabled: true`.
So the 13 tables have to exist in prod or those screens fail on first load. The
"do not apply" decision below is therefore **closed**.

Do not run the old deferred file: it was written 2026-07-26 and has since drifted
from the Drizzle schema on 7 of its 13 tables — `resource_bookings` (missing the
thesis-defence/guest fields, `booking_type`, `department_id`, `chair_id`,
`study_program_id`, `contact_email`, `cancelled_at`), `timetable_versions`
(`label`/`generated_at`/`created_by_user_id` vs its old `name`/`note`/`created_by`),
`timetable_entries` (`occurrence_key`), `timetable_change_requests` (`change_type`,
`proposed_instructor_id`), `timetable_version_history` (`snapshot_json`,
`change_summary`, `changed_by_user_id`), plus `teacher_availability` /
`room_availability` column differences. Applying it would create tables the code
cannot read.

The new file was generated from the **live dev database** on 2026-08-02, after a
three-way check (Drizzle schema vs dev vs prod) confirmed dev is column-for-column
identical to the schema, with all 28 indexes present.

**Additive and safe:** 13 `CREATE TABLE IF NOT EXISTS` + 28 `CREATE INDEX IF NOT
EXISTS`, wrapped in one transaction with a trailing gate that aborts if any table
is missing. No `DROP`, no `ALTER TABLE`, no `UPDATE`, no `DELETE` — it never
touches a row or column that exists in prod today, so it cannot lose data. Verified
2026-08-02 by applying it twice against a scratch schema seeded with only the four
prerequisites (`faculties`, `study_programs`, `assistants`, `subjects`, all present
in prod): both runs succeeded, confirming idempotency.

**Dev needs nothing** — it already has all 13 tables, every column and every index.

## Applied 2026-07-30: `2026-07-30_quiz_lockdown_mode.sql`

Lockdown mode (#41): `quizzes."lockdownMode"` plus `quiz_attempts."focusLossCount"`/`"focusEvents"`.
**Gates the deploy** — the quiz row mapper selects `lockdownMode` and the attempt mapper selects
both attempt columns, so the new code against the old schema fails on every quiz read and every
attempt start.

Catalog-only (`ADD COLUMN` with constant defaults, PostgreSQL 11+): no rewrite, no scan, brief lock.
Every existing quiz defaults to opted out, so nothing changes behaviour until an assistant turns it
on per quiz.

## Applied 2026-07-30: the two `2026-07-30_sessions_*` files

Both touch `sessions` and ship with the attendance heatmap (#14). Apply them in filename order —
`last_opened_at` first, then `created_at_timestamptz`.

* **`sessions_last_opened_at.sql` — gates the deploy.** `SessionBaseRepository` selects the whole
  row and `save()` writes `lastOpenedAt`, so the new code against the old schema fails on every
  session read and every QR generation. Catalog-only (`ADD COLUMN`, no default, no rewrite).
* **`sessions_created_at_timestamptz.sql` — does not crash anything, but the feature is wrong
  without it.** The physical column was `timestamp without time zone` while Drizzle always declared
  `withTimezone: true`; `AT TIME ZONE` means the opposite thing on the two types, so the heatmap
  bucketed every session two hours early (three in winter). Measured on dev before applying: a
  session stored `2026-07-29 10:03:53` was reported in hour 8; after, hour 10.

  Unlike everything else in this table, this one **rewrites the table** (`ALTER COLUMN … TYPE`,
  ACCESS EXCLUSIVE lock) and **converts data**. It is guarded by a catalog check so it is a no-op
  on an already-converted database — do not remove that guard, since running the conversion twice
  would shift every row a second time.

  `subjects."createdAt"` and `attendances."recordedAt"` have the same drift and are deliberately
  left alone: no code does timezone arithmetic on them, and `attendances` is the largest table in
  the schema.

## Applied 2026-07-30: `2026-07-29_feature_batch.sql`

One file covering #155, #158, #159, #163 and #171. It replaces the five per-feature files
originally written for this batch (`invoice_dunning`, `document_templates`,
`webauthn_credentials`, `login_events`, `refresh_tokens`), merged on 2026-07-29 because they
ship as one deploy and applying a subset leaves the application half-migrated.

Applied to **prod on 2026-07-30**, together with the rest of the batch, once the feature work was
finished. Dev was verified directly on 2026-07-29 — all four tables and both
`billing.invoices` columns are present.

It is additive and `IF NOT EXISTS` throughout, so applying it to prod is safe to re-run and
cannot affect existing rows. Existing invoices default to `dunning_stage = 0`, so no historical
invoice is retroactively pulled into the reminder schedule.

**Two of its five sections gate the deploy. Apply the file before or with the code:**

* **`billing.invoices` (#163)** — the invoice row mapper reads `dunning_stage` and
  `dunning_last_sent_at`, so shipping the code without them breaks *every* invoice read, not
  just the reminder cron.
* **`refresh_tokens` (#158)** — corrected 2026-07-29. This was previously recorded here as
  *not* gating, on the grounds that `RefreshTokenService` takes the repository as an optional
  dependency and falls back to stateless behavior. **That fallback is unreachable in
  production:** DI (`Infrastructure/di/services/buildAuthServices.ts:59`) always supplies
  `r.refreshTokenRepo`. With the code live and the table absent, issuing a refresh token
  INSERTs into a table that does not exist and **every student and assistant login fails with
  a 500**. The optional argument exists so unit tests can construct the service without a
  store; it is not a production degradation path.

The other three sections degrade quietly and do not gate: an absent `login_events` means an
empty history (which suppresses alerts rather than firing them), and absent
`webauthn_credentials` / `document_templates` mean those features simply have no rows.

## Applied 2026-07-30: `2026-07-29_quiz_team_windows.sql`

**Applied to prod and dev 2026-07-30.** Adds one table, `quiz_team_windows`, for proposal #52
(per-team quiz availability windows). Additive and `IF NOT EXISTS` throughout — it creates a
new table plus three indexes, touches no existing table, and changes no existing row.

Keyed on `project_teams`, **not** `student_groups`. `student_groups` is one of the 13 deferred
timetable tables below and does not exist in production, so an override keyed on it would be
dead on prod. `project_teams` is live and is already the group concept assistants populate.

It gates the *feature*, not the deploy: without the table, `QuizTeamWindowRepository`'s SELECT
fails, so quiz start would error. Apply it before or with the code that ships the feature. Every
quiz with no override rows behaves exactly as it does today, so there is no behaviour change for
existing quizzes once applied.

## Applied 2026-07-30: `2026-07-29_published_flashcard_sets.sql`

**Applied to prod and dev 2026-07-30.** Adds two tables, `published_flashcard_sets` and
`published_flashcards`, for proposal #54 (assistants publish curated flashcards to
a subject's students).

**Strictly additive** — two new tables plus three indexes, `IF NOT EXISTS`
throughout and safe to re-run. It alters no existing table, changes no column's
nullability, and touches no existing row. In particular `flashcard_sets` and
`flashcards` are left exactly as they are, so every existing student flashcard
query behaves identically before and after.

It gates the *feature*, not the deploy. Nothing in the existing code path reads
either table: the student flashcard routes and `FlashcardService` are unchanged,
and the new `PublishedFlashcardService` is reached only from the new routes. With
the code live and the tables absent, only the new publish/browse endpoints error;
every other endpoint, including all existing flashcard endpoints, is unaffected.
Apply it before or with the code that ships the feature.

Two deliberate choices, both argued in the file's header:

* **Separate tables rather than making `flashcard_sets.student_id` nullable.**
  The alternative (one table, nullable `student_id` + `assistant_id` + a CHECK for
  exactly one owner) would have dropped a NOT NULL — not additive — and turned all
  11 existing student-only flashcard contracts into dual-role routes whose single
  ownership gate becomes an owner-kind branch. Disjoint tables make the leak
  unrepresentable instead of merely forbidden: no row is addressable by both roles,
  so there is no branch to get wrong.
* **Card text is snapshotted, not a FK to `questions`.** Publishing copies the
  text. A reference would let a later bank edit silently rewrite what students
  already study, and would make a bank deletion decide via `ON DELETE` whether
  students keep their material.

## Superseded 2026-08-02 — do not apply: `2026-07-26_timetable_deferred.sql`

**Obsolete on both counts.** The feature has since shipped (so the hold below no
longer applies), and this file's DDL has drifted from the schema on 7 of 13 tables.
Use `2026-08-02_timetable_enable_prod.sql` instead. Kept only as a historical record.

The original rationale, for context — the timetable / rooms / resource-booking
feature was disabled in the UI, so its 13 tables stayed out of production until the
feature actually shipped:

`rooms`, `room_equipment`, `room_availability`, `resources`, `resource_bookings`,
`resource_booking_equipment`, `student_groups`, `teacher_availability`,
`timetable_versions`, `timetable_entries`, `timetable_entry_instructors`,
`timetable_change_requests`, `timetable_version_history`

A schema-drift check against prod will flag all 13 as missing. **That is
expected — it is a decision, not an oversight.** Do not run the migration to
make the diff clean. When the feature is ready, run it: it is additive and
`IF NOT EXISTS` throughout, so it is safe to re-run and cannot affect existing
data.

Note that **dev already has these tables** (via `drizzle-kit push`), so dev and
prod legitimately differ here. Dev matching the Drizzle schema is not evidence
that prod should.

## Closed 2026-07-28: `attendance_summaries`

Was missing from prod while present in dev. The DDL had lived only in
[`../../RETENTION.md`](../../RETENTION.md) ("DDL for environments") — the rest of
that block was applied to prod but the `CREATE TABLE` itself had been skipped,
so it was a partially-applied block rather than a forgotten one.

Now extracted into `2026-07-28_attendance_summaries.sql` and applied to prod
(table + 3 indexes + 2 FK cascades verified, 0 rows). Keep the migration file as
the canonical source; `RETENTION.md`'s copy is documentation of the retention
design, not the thing you run.

This mattered because `AttendanceBaseRepository` reads the table inside a
`Promise.all` with no feature flag or fallback, and
`RetentionService.upsertAttendanceSummaries` writes it.

## Applied 2026-07-30 (via `feature_batch`): `2026-07-29_document_templates.sql`

**Superseded — this standalone file no longer exists; its DDL ships inside
`2026-07-29_feature_batch.sql`, applied to prod 2026-07-30.** Creates `document_templates` for the faculty
"save as template" feature (proposal #171).

Apply it before or together with the deploy that ships the feature:
`DocumentTemplateRepository` reads and writes the table unconditionally, so the
template gallery's faculty section errors without it. The file is additive and
`IF NOT EXISTS` throughout, so applying it early is harmless.

Two deliberate choices, both explained in the file's header: `faculty_id` is a
bare integer (not an FK) because faculties are control-plane data and documents
are tenant data, and `created_by` is `ON DELETE SET NULL` so a template survives
its author's account being removed.

## Applied 2026-07-30 (via `feature_batch`): `2026-07-29_invoice_dunning.sql`

**Superseded — this standalone file no longer exists; its DDL ships inside
`2026-07-29_feature_batch.sql`, applied to prod 2026-07-30.** Adds `dunning_stage` / `dunning_last_sent_at` to
`billing.invoices` plus a partial index, for overdue-invoice reminders
(proposal #163).

Apply it before or together with the deploy that ships the feature:
`InvoiceRepository`'s row mapper reads both columns and
`findOverdueForDunning`/`advanceDunningStage` query them, so every invoice read
breaks without it — not just the reminder job. The file is additive and
`IF NOT EXISTS` throughout, so applying it early is harmless.

`dunning_stage` is a counter rather than a "last reminded at" timestamp on
purpose: reminders follow a fixed 7/14/30-day schedule and each level must go
out exactly once, so re-running the cron the same day must be a no-op. The
service advances the stage conditionally (`WHERE dunning_stage = <expected>
AND status = 'issued' AND paid_at IS NULL`), which is what makes overlapping
runs and a payment landing mid-send safe.

## Applied 2026-07-30: `2026-07-29_subject_qr_rotate_interval.sql`

**Not yet applied to prod.** Adds a nullable `qr_rotate_interval_sec` to `subjects`,
making the rotating-QR cadence a per-subject setting instead of a client-side
constant (proposal #2).

Apply it before or together with the deploy that ships the feature.
`SubjectBaseRepository`'s row mapper reads the column on every subject read, so
without it *all* subject queries break, not just the QR screen. The file is additive
and `IF NOT EXISTS`, so applying it early is harmless — nothing reads the column
until the new code ships.

Nullable with no default on purpose: NULL means "inherit the global
`QR_ROTATE_INTERVAL_SEC`", whose default (30s) is exactly the value the web client
hardcoded before this change. Existing subjects therefore keep today's cadence by
construction rather than via a backfill, and "never configured" stays
distinguishable from "deliberately set to 30s".

The 10..300s bounds are enforced in Zod and re-clamped in `SubjectBaseService`, not
by a CHECK constraint — consistent with the neighbouring `absenceThreshold` /
`minAttendancePct` tuning columns, and it keeps a future bounds change from needing
a second migration.

## Applied 2026-07-30: `2026-07-29_digest_cadence.sql`

**Applied to prod and dev 2026-07-30.** Adds one column, `"digestCadence" VARCHAR(10) NOT NULL
DEFAULT 'off'`, to both `assistants` and `students`, plus a CHECK constraint and one
partial index per table, for proposal #71 (user-configurable digest cadence).

**Blocks the feature, not the deploy.** Nothing on a request path reads the column: it
is read only by the two digest cron endpoints (`/reports/digest/run?cadence=daily|weekly`),
which fail closed — an absent column makes the recipient query error, the cron run
returns 500, and no user-facing screen is affected. The preference read/write endpoints
are new in the same deploy, so there is no older client that expects them to work.

Additive and idempotent throughout, so it is safe to apply before the code and safe to
re-run.

**The one behavioural guarantee: no assistant's current digest changes on deploy.**
Section 3 backfills `digestCadence = 'weekly'` for every row where the pre-existing
`weeklyDigestEmailEnabled = TRUE`, so anyone opted into today's weekly digest keeps
receiving it weekly without touching their settings. The `UPDATE` is guarded by
`AND "digestCadence" = 'off'`, so re-running after someone has since chosen `'daily'`
does not stomp their choice.

`weeklyDigestEmailEnabled` is deliberately **not** dropped. Dropping it in the same
migration that adds the replacement would make the deploy order-sensitive — a warm
Vercel instance still running the previous build selects that column and would start
erroring mid-rollout. The API keeps both in sync on write, and the boolean can be
dropped in a separate later migration once no deployed build reads it.

Students get the column but **no backfill** — every student row stays `'off'`. Opting an
entire student body into a recurring email without asking is the fastest way to get the
whole channel muted, and a periodic summary is not safely "transactional" under
CAN-SPAM/GDPR reasoning (it is opted into, not contractually necessary). Students opt in
from settings.

## Gotcha: prod has three schemas

`public`, `billing`, `cron`. The billing tables (`invoices`, `invoice_lines`,
`invoice_number_seq`) live in `billing`, not `public`. A drift check that scans
only `table_schema = 'public'` will report them as missing; they exist.
