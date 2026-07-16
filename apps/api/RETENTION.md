# Data Retention Policy — tapiz-lms API

> Single source of truth for what gets purged, when, and how. The implementation lives in
> `Application/services/maintenance/RetentionService.ts` (policy constants at the top) —
> keep the two in sync. Decided 2026-07-16; analysis in
> `_local/reference/campus-sharding-analysis.md` (workspace root, gitignored).

## Policy at a glance

| Data | Retention | Mechanism |
|---|---|---|
| `attendances` (raw QR scans) | Current + previous **academic year** (years start Oct 1; ≈15-month grace) | Rolled up into `attendance_summaries` per (student, subject), then purged per closed academic year |
| `attendance_summaries` | **Forever** | Written by the retention job before each purge; idempotent upsert |
| `notifications` (+ `notification_reads` via cascade) | 12 months | Batched delete by `createdAt` |
| `activity_logs` | 12 months | Batched delete by `created_at` |
| `audit_logs` | 24 months (admin/compliance value ages slower) | Batched delete by `created_at` |
| `content_drafts` | Own `expires_at` (7-day TTL on write) | Batched delete — the purge the schema comment always promised |
| Grades / scoresheets (all `score_*`, versions) | **Forever — never purged** (academic record) | — |
| Knowledge (quizzes, attempts, answers) | Kept (results feed grades). *Future candidate:* purge per-answer rows ≥2 years after the attempt, keep attempt totals — **not implemented, decide separately** | — |
| Forms + responses | Kept. *Future candidate:* archive responses of closed forms ≥2 years — not implemented | — |
| Documents (Tapiz Docs), materials, posts, subjects, sessions | Forever (sessions rows are small and anchor summaries' totals; material files live in the Storage service with its own lifecycle rules) | — |
| Material public tokens | Already self-expiring (`expires_at` checked on read) | Pre-existing |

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

Dev uses `drizzle-kit push` / manual DDL. For prod, the additive statement is:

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
```

## User-facing transparency

The assistant web UI shows a retention notice on the attendance views (i18n key
`attendance.retentionNotice`, all 5 locales) explaining that per-session records are kept
for the current + previous academic year and older years show aggregate counts only.

## Scaling note

If `attendances` ever grows past what batched deletes handle comfortably (~tens of millions
of rows per purge), the next step is partitioning by academic year + `DROP PARTITION`
(instant, no bloat) — see the campus-sharding analysis. Not needed at current scale.
