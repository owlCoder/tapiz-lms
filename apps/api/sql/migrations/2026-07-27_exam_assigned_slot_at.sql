-- 2026-07-27 — restore exam_registrations.assigned_slot_at on production
--
-- Drift, not a new feature: the column is declared in 01_create.sql:909 and in
-- exam.schema.ts (`assignedSlotAt`), but production was provisioned before it
-- landed, so the live table only had id / exam_term_id / student_id /
-- registered_at. ExamRepository writes it (`.set({ assignedSlotAt })`, line 267)
-- and reads it back (lines 144, 167, 282), so assigning a slot to a registration
-- failed on production with "column does not exist" while working everywhere else.
--
-- Safe to run on a live database:
--   * ADD COLUMN with no DEFAULT and no NOT NULL is catalog-only in PostgreSQL 11+
--     — it does not rewrite the heap and does not scan existing rows.
--   * Existing rows read back as NULL, which is exactly what the application
--     already treats as "no slot assigned yet".
--   * IF NOT EXISTS makes it idempotent, so re-running it (or running it against
--     dev, which already has the column) is a no-op.
--   * No data is read, moved or deleted. The lock is a brief ACCESS EXCLUSIVE for
--     the catalog update only; exam_registrations holds 0 rows on production.

ALTER TABLE exam_registrations
  ADD COLUMN IF NOT EXISTS assigned_slot_at TIMESTAMPTZ;

-- Verification (expects the four canonical columns plus assigned_slot_at):
--   SELECT column_name FROM information_schema.columns
--   WHERE table_name = 'exam_registrations' ORDER BY ordinal_position;
