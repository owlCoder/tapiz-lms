-- ============================================================
-- 02_indexes.sql  —  All indexes
-- Run after 01_create.sql
-- Each index is justified by a real query in the codebase.
-- ============================================================

-- ── assistants ───────────────────────────────────────────────
-- (email UNIQUE constraint already creates an index — nothing extra needed)

-- ── subjects ─────────────────────────────────────────────────
-- findSubjectsByAssistant filters active subjects by owner
CREATE INDEX idx_subjects_assistant_active
  ON subjects (assistant_id, "isActive")
  WHERE "isActive" = TRUE;

-- Subject list ordered by sort_order within an assistant
CREATE INDEX idx_subjects_sort_order
  ON subjects (assistant_id, sort_order);

-- Browsable/filter queries that filter by academicYear
CREATE INDEX idx_subjects_academic_year
  ON subjects ("academicYear");

-- ── subject_assistants ───────────────────────────────────────
-- hasAccess / assign / unassign always query on (subject_id, assistant_id)
CREATE INDEX idx_subject_assistants_lookup
  ON subject_assistants (subject_id, assistant_id);

-- ── students ─────────────────────────────────────────────────
-- findByIndexNumber — registration dedup check
CREATE INDEX idx_students_index_number
  ON students ("indexNumber");

-- Queries that filter or group by grupa
CREATE INDEX idx_students_grupa
  ON students (grupa);

-- (email UNIQUE + smer/indexNumber/enrollmentYear UNIQUE already covered by constraints)

-- ── sessions ─────────────────────────────────────────────────
-- findAllBySubject + report aggregations order by sessionNumber
CREATE INDEX idx_sessions_subject_number
  ON sessions (subject_id, "sessionNumber");

-- findActiveBySubject — filters isActive=true + qrExpiresAt
CREATE INDEX idx_sessions_active_expires
  ON sessions (subject_id, "isActive", "qrExpiresAt")
  WHERE "isActive" = TRUE;

-- QR scan lookup — high-frequency point query
CREATE INDEX idx_sessions_qr_token
  ON sessions ("qrToken");

-- ── attendances ──────────────────────────────────────────────
-- getStatsBySubject — groups by session with student filter
CREATE INDEX idx_attendances_session_stats
  ON attendances (session_id, student_id, "recordedAt");

-- getMatrixBySubject — joins on (session_id, student_id) pair
CREATE INDEX idx_attendances_session_student
  ON attendances (session_id, student_id);

-- ── student_subjects ─────────────────────────────────────────
-- findEnrollment(studentId, subjectId) + enrollment checker
CREATE INDEX idx_student_subjects_subject_student
  ON student_subjects (subject_id, student_id);

-- findStudentSubjects — lists subjects for a student
CREATE INDEX idx_student_subjects_student_id
  ON student_subjects (student_id);

-- findSubjectStudents — lists students ordered by enrolledAt
CREATE INDEX idx_student_subjects_enrolled
  ON student_subjects (subject_id, "enrolledAt" DESC);

-- ── notifications ────────────────────────────────────────────
-- All notification queries filter on student_id + isRead + order by createdAt
CREATE INDEX idx_notifications_student_read
  ON notifications (student_id, "isRead", "createdAt" DESC);

-- ── score_sheets ─────────────────────────────────────────────
-- listBySubject — primary access pattern for sheets
CREATE INDEX idx_score_sheets_subject
  ON score_sheets (subject_id);

-- ── score_columns ────────────────────────────────────────────
-- getSheetFull loads all columns for a sheet
CREATE INDEX idx_score_columns_sheet
  ON score_columns (sheet_id);

-- ── score_rows ───────────────────────────────────────────────
-- getSheetFull loads all rows for a sheet
CREATE INDEX idx_score_rows_sheet
  ON score_rows (sheet_id);

-- Partial: StudentSheetQueryService finds a student's own row
CREATE INDEX idx_score_rows_student_id
  ON score_rows ("studentId")
  WHERE "studentId" IS NOT NULL;

-- ── score_cells ──────────────────────────────────────────────
-- Every cell load — cells fetched by row_id
CREATE INDEX idx_score_cells_row
  ON score_cells (row_id);

-- upsert conflict detection — unique (row, column) pair
-- Note: the UNIQUE constraint in CREATE TABLE already creates this index.
CREATE UNIQUE INDEX idx_score_cells_row_col
  ON score_cells (row_id, column_id);

-- ── sheet_versions ───────────────────────────────────────────
-- Version history queries filter + order by (sheet_id, createdAt)
CREATE INDEX idx_sheet_versions_sheet
  ON sheet_versions (sheet_id, "createdAt");

-- ── forms ────────────────────────────────────────────────────
-- FormBaseService lists forms by assistant
CREATE INDEX idx_forms_assistant
  ON forms (assistant_id);
-- (publicToken UNIQUE constraint already creates an index)

-- ── form_questions ───────────────────────────────────────────
-- Form detail queries load questions by form_id
CREATE INDEX idx_form_questions_form
  ON form_questions (form_id);

-- ── form_responses ───────────────────────────────────────────
-- FormResponseService queries responses by form_id
CREATE INDEX idx_form_responses_form
  ON form_responses (form_id);

CREATE INDEX IF NOT EXISTS idx_posts_subject         ON posts (subject_id);
CREATE INDEX IF NOT EXISTS idx_posts_subject_created ON posts (subject_id, "createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_posts_assistant       ON posts (assistant_id);

CREATE INDEX IF NOT EXISTS idx_post_attachments_post ON post_attachments (post_id);

CREATE INDEX IF NOT EXISTS idx_materials_subject        ON materials (subject_id);
CREATE INDEX IF NOT EXISTS idx_materials_subject_folder ON materials (subject_id, folder);
CREATE INDEX IF NOT EXISTS idx_materials_assistant      ON materials (assistant_id);
CREATE INDEX IF NOT EXISTS idx_material_attachments_material ON material_attachments (material_id);