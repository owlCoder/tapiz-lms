# Data Retention Policy — tapiz-lms API

> Single source of truth for what gets purged, when, and how. The implementation lives in
> `Application/services/maintenance/RetentionService.ts` (policy constants at the top) —
> keep the two in sync. Decided 2026-07-16; analysis in
> `_local/reference/lms/campus-sharding-analysis.md` (workspace root, gitignored).

## Policy at a glance

| Data | Retention (default, per-university override possible) | Mechanism |
|---|---|---|
| `attendances` (raw QR scans) | Current + previous **academic year** (years start Oct 1; ≈15-month grace) — not overridable | Rolled up into `attendance_summaries` per (student, subject), then purged per closed academic year |
| `attendance_summaries` | **Forever** | Written by the retention job before each purge; idempotent upsert |
| `notifications` (+ `notification_reads` via cascade) | 12 months | Batched delete by `createdAt` |
| `activity_logs` | 12 months | Batched delete by `created_at` |
| `audit_logs` | 12 months (aligned with the other operational logs; was 24) | Batched delete by `created_at` |
| `storage_audit_log` (file uploads, deletes, quota and type rule changes) | 12 months (not overridable) | Batched delete by `created_at`; `storage_files` and the objects themselves are never purged |
| `login_events` | 6 months (not overridable) | Batched delete by `created_at` |
| `content_drafts` | Own `expires_at` (7-day TTL on write) | Batched delete — the purge the schema comment always promised |
| `office_hours_slots` (+ `office_hours_bookings` via cascade) | 12 months after `starts_at` | Batched delete — past slots have no ongoing value once the term has aged out |
| `quiz_attempts` in-progress JSON (`draftAnswers`, `questionOrder`, `optionOrders`) | Cleared 12 months after `submittedAt` | Batched `UPDATE` to `'{}'`/`'[]'` — **never** touches `score`/`maxScore` |
| Completed practice `quiz_attempts` (+ `attempt_answers` via cascade) | Keep latest **10 per (student, quiz)**; purge older completed practice attempts | Batched ranked delete — active attempts and academic/non-practice attempts are excluded |
| Grades / scoresheets (all `score_*`, versions) | **Forever — never purged** (academic record) | — |
| Point change history (`score_cell_changes`: who, when, old and new value) | **Forever — never purged**. No foreign keys, so it outlives the sheet, row and student it describes | Written by `ScoreCellRepository` in the same transaction as the value |
| Academic knowledge results: `quiz_attempts.score`/`maxScore`, `attempt_answers.selectedOptions` | **Forever — never purged** (feeds grades + results review UI) | —; practice attempts beyond the cap are the explicit exception |
| Forms + responses | Kept. *Future candidate:* archive responses of closed forms ≥2 years — not implemented | — |
| Documents (Tapiz Docs), decks (Tapiz Slides), materials, posts, subjects, sessions | Forever (sessions rows are small and anchor summaries' totals; material files and inline Docs/Decks images live in file storage (the R2/S3 bucket), which keeps files until they are deleted, no expiry) | — |
| Document body objects in file storage (`document-content/<documentId>`, one JSON object per saved version) | Only the version a document points at (`documents.content_file_id`) is kept | A save deletes the replaced object at once; `POST /retention/document-content-gc` (weekly, same workflow) lists every body object under the `lms` storage scope, including those of deleted subjects, and deletes the ones older than 24 h that no document points at. Resumable by `cursor`; storage failures are reported (`failures`) and fail the job. Embedded images are never hard-deleted by it |
| Material public tokens | Already self-expiring (`expires_at` checked on read) | Pre-existing |

## Per-university retention overrides

The 5 month-counts above (notifications/activity_logs/audit_logs/office_hours_slots/quiz_attempt
payloads) are **global defaults**, hardcoded as constants in `RetentionService.ts`. A university
can override any of them via `PATCH /institutions/admin/universities/:id` (super_admin only):
`notificationRetentionMonths`, `activityLogRetentionMonths`, `auditLogRetentionMonths`,
`officeHoursRetentionMonths`, `quizAttemptPayloadRetentionMonths` (1–120, or `null` to clear the
override and fall back to the default).

Resolution happens in SQL via `COALESCE(universities.<column>, <default>)`, joined per row to its
owning university:

- `notifications`/`office_hours_slots` → `assistant_id` → `assistants.universityId`.
- `activity_logs`/`audit_logs` → `facultyId` → `faculties.universityId`. `audit_logs.actorId` is
  polymorphic across roles (student/assistant/faculty_manager/super_admin), so scoping goes
  through `facultyId` (already populated on faculty-scoped audit actions), not `actorId`.
- `quiz_attempts` → `quiz_id` → `quizzes.assistant_id` → `assistants.universityId`.
- Rows with no resolvable owning university (e.g. super_admin-level actions with no `facultyId`,
  or an orphaned FK) always fall back to the global default — never skipped, never scoped wrong.
- `attendances` retention (academic-year based) is **not** overridable per university — it stays
  a fixed global policy tied to the academic calendar, not a month-count.

Why `audit_logs` dropped from 24 to 12 months: the original 24-month figure treated every
audit action as equally compliance-sensitive, but the action list (`Domain/models/AuditLog.ts`)
mixes genuinely sensitive events (`login`, `license_*`, `invoice_*`, student/assistant
activation) with high-frequency operational ones (`attendance_added`/`removed` fires per QR
scan correction). Rather than split the table into two retention classes, it's aligned to the
same 12 months as `activity_logs`/`notifications` — simpler, and 12 months already covers a
full academic year plus grace for any dispute. Revisit only if a real compliance need for
longer audit history surfaces.

Why `quiz_attempts` gets its JSON stripped instead of the whole row deleted for academic/non-practice
attempts: `score`/`maxScore` are the academic record (never purged, matches grades policy) and
`attempt_answers.selectedOptions` is still read by the results-review UI (`QuizAttemptQueryRepository`)
for as long as a student might revisit their results. Only the *working state* used while the
attempt was in progress (`draftAnswers`, `questionOrder`, `optionOrders`) has no value after
submission and ages out. The separate practice cap is the only rule that deletes complete attempt
rows, and it does so only beyond the latest-ten allowance.

### Practice-quiz attempt cap (decided 2026-08-02)

Practice mode (`quizzes."isPractice"`) deliberately skips the `maxAttempts` check
(`QuizAttemptStartService`), so one student can generate unlimited `quiz_attempts` +
`attempt_answers` rows. Practice attempts are not academic records: `QuizCrudService` forces
`scoreColumnId` to `null`, so they never reach a grade.

The retention job now keeps the latest 10 **completed** attempts for each `(student_id, quiz_id)`
pair, ordered by `submittedAt DESC, id DESC`, and deletes only ranks greater than 10. This is a
row-count bound rather than a time window, so a student who completes fewer than 10 attempts keeps
all of them and a heavily retried quiz converges to 10 after the next run.

The delete is batched with a `ROW_NUMBER()` ranking subquery. `attempt_answers.attempt_id` has an
`ON DELETE CASCADE` foreign key in the Drizzle schema and bootstrap/create SQL, so child answers
are removed atomically with the parent. Active (`submittedAt IS NULL`) attempts and all
academic/non-practice attempts are excluded by the ranked source query.

Why `login_events` is 6 months and **not shorter**: these rows are read on the login path to
decide whether a sign-in is familiar, and that comparison looks back
`FAMILIAR_WINDOW_DAYS = 90` (`LoginAnomalyService.ts`). Any retention below 90 days silently
breaks the detection itself — a device used only during an exam period would age out of the
table and then trigger a false "new device" alert on its next legitimate use. 90 days is
therefore a hard floor, not a preference; 6 months keeps that floor while also giving the
account UI a usable sign-in history. It is deliberately **not** in the per-university override
set: the value is coupled to a detection constant, not to a compliance preference.

Why attendance purges by **closed academic year** and not a rolling 365 days: a rolling
window would eat October rows of the *previous* year mid-appeal/retake season. The job keeps
the current and previous academic years raw and purges strictly older ones, after writing
the per-(student, subject) rollup — so historical per-subject attendance (`attended/total`)
remains queryable forever, only per-session detail is dropped.

## How it runs

`POST /retention/run` — CRON_SECRET bearer token (same non-contract precedent as
`/attendance/flush`). Optional `?dryRun=1` returns candidate counts without touching data.

- Deletes run in batches of 5000 via `LIMIT` subselects (each statement stays under the 8s
  `statement_timeout`), within a 40s time budget (Vercel `maxDuration: 60`).
- Response `done: false` means batches remain — the external cron simply calls again.
- Aggregation happens **before** deletion and is idempotent; a run dying between the two
  steps re-aggregates harmlessly next time.
- Suggested schedule: weekly (e.g. Sunday 03:00), same external cron that drives the flush
  endpoints. First production run: call with `?dryRun=1` and eyeball the counts.

## DDL for environments

Schema (including `attendance_summaries`, `universities.*_retention_months` columns, and
`idx_quiz_attempts_submitted_at`) is defined in `src/Infrastructure/db/schema/*.ts` and applied
with `npm run db:push` (both dev and prod — see `CLAUDE.md` "Migrations / prod schema state").
The copy below is kept as documentation of the retention design, not the thing you run.

For reference, the additive statements are:

```sql
CREATE TABLE IF NOT EXISTS attendance_summaries (
  id             SERIAL PRIMARY KEY,
  student_id     INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id     INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  academic_year  VARCHAR(9) NOT NULL,
  attended_count INTEGER NOT NULL,
  total_sessions INTEGER NOT NULL,
  aggregated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS attendance_summaries_student_subject_unique
  ON attendance_summaries (student_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_attendance_summaries_subject
  ON attendance_summaries (subject_id);
CREATE INDEX IF NOT EXISTS idx_attendance_summaries_student_year
  ON attendance_summaries (student_id, academic_year);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_submitted_at
  ON quiz_attempts ("submittedAt");

ALTER TABLE universities ADD COLUMN IF NOT EXISTS notification_retention_months INTEGER;
ALTER TABLE universities ADD COLUMN IF NOT EXISTS activity_log_retention_months INTEGER;
ALTER TABLE universities ADD COLUMN IF NOT EXISTS audit_log_retention_months INTEGER;
ALTER TABLE universities ADD COLUMN IF NOT EXISTS office_hours_retention_months INTEGER;
ALTER TABLE universities ADD COLUMN IF NOT EXISTS quiz_attempt_payload_retention_months INTEGER;
```

## User-facing transparency

The assistant web UI shows a retention notice on the attendance views (i18n key
`attendance.retentionNotice`, all 5 locales) explaining that per-session records are kept
for the current + previous academic year and older years show aggregate counts only.

## Scaling note

If `attendances` ever grows past what batched deletes handle comfortably (~tens of millions
of rows per purge), the next step is partitioning by academic year + `DROP PARTITION`
(instant, no bloat) — see the campus-sharding analysis. Not needed at current scale.
