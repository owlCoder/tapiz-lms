-- ============================================================================
-- attendance_summaries — retention rollup table.
--
-- Closes a partially-applied block: the rest of RETENTION.md's "DDL for
-- environments" (universities.*_retention_months, idx_quiz_attempts_submitted_at)
-- was already applied to production, but this CREATE TABLE was skipped, so
-- AttendanceBaseRepository's summary query and RetentionService's rollup had no
-- table to hit. Dev already had it via `drizzle-kit push`.
--
-- Additive and IF NOT EXISTS throughout: safe to re-run, touches no existing rows.
-- Mirrors attendanceSummaries in src/Infrastructure/db/schema/attendance.schema.ts.
-- ============================================================================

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
