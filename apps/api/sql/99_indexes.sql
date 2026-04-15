-- ============================================================
-- KRITIČNI INDEKSI ZA ATTENDANCE STATISTIKU
-- ============================================================

-- 1. Za getStatsBySubject() - glavni endpoint
CREATE INDEX IF NOT EXISTS idx_attendances_session_stats 
ON attendances (session_id, student_id, "recordedAt");

-- 2. Za COUNT queries u getStatsBySubject()
CREATE INDEX IF NOT EXISTS idx_attendances_count_by_session 
ON attendances (session_id);

-- 3. Za getMatrixBySubject() - matrica prisustva
CREATE INDEX IF NOT EXISTS idx_attendances_student_session 
ON attendances (student_id, session_id);

-- 4. Sessions indeksi
CREATE INDEX IF NOT EXISTS idx_sessions_subject_id 
ON sessions (subject_id);

CREATE INDEX IF NOT EXISTS idx_sessions_active_expires 
ON sessions (subject_id, "isActive", "qrExpiresAt") 
WHERE "isActive" = true;

-- 5. StudentSubjects indeksi
CREATE INDEX IF NOT EXISTS idx_student_subjects_subject_student 
ON student_subjects (subject_id, student_id);

-- 6. Subjects indeksi
CREATE INDEX IF NOT EXISTS idx_subjects_assistant_active 
ON subjects (assistant_id, "isActive") 
WHERE "isActive" = true;

-- 7. Notifications indeksi
CREATE INDEX IF NOT EXISTS idx_notifications_student_read 
ON notifications (student_id, "isRead", "createdAt" DESC);

-- 8. SubjectAssistants indeksi
CREATE INDEX IF NOT EXISTS idx_subject_assistants_lookup 
ON subject_assistants (subject_id, assistant_id);

-- 9. Dodatni indeks za sessions po subject_id i sessionNumber
CREATE INDEX IF NOT EXISTS idx_sessions_subject_number 
ON sessions (subject_id, "sessionNumber");

-- 10. Indeks za attendances po vremenu (za vremenske upite)
CREATE INDEX IF NOT EXISTS idx_attendances_recorded_at 
ON attendances ("recordedAt" DESC);

-- 11. Indeks za student_subjects sa enrolledAt
CREATE INDEX IF NOT EXISTS idx_student_subjects_enrolled 
ON student_subjects (subject_id, "enrolledAt" DESC);

-- =====================================================
-- Add missing performance indexes
-- Run this on your PostgreSQL database
-- =====================================================

-- 1. Check for duplicates before creating the UNIQUE index on score_cells
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM score_cells
        GROUP BY row_id, column_id
        HAVING COUNT(*) > 1
        LIMIT 1
    ) THEN
        RAISE EXCEPTION 'Duplicate (row_id, column_id) exist in score_cells. Please resolve them before creating the unique index.';
    END IF;
END $$;

-- 2. Create indexes (IF NOT EXISTS prevents errors on re-run)

-- score_rows: find a student's own row without a full scan
CREATE INDEX IF NOT EXISTS idx_score_rows_student_id
ON score_rows ("studentId")
WHERE "studentId" IS NOT NULL;

-- score_cells: composite unique index for upsert conflict detection
CREATE UNIQUE INDEX IF NOT EXISTS idx_score_cells_row_col
ON score_cells (row_id, column_id);

-- attendances: composite covers both matrix and per-student stats
CREATE INDEX IF NOT EXISTS idx_attendances_session_student
ON attendances (session_id, student_id);

-- twofa_codes: speeds up findValidCode(email, code) lookup
-- NOTE: column name "expiresAt" must match exact case in DB; if your column is "expires_at", change accordingly
CREATE INDEX IF NOT EXISTS idx_twofa_email_used_expires
ON twofa_codes (email, used, "expiresAt");

-- student_subjects: both directions needed for enrollment queries
CREATE INDEX IF NOT EXISTS idx_student_subjects_student_id
ON student_subjects (student_id);

CREATE INDEX IF NOT EXISTS idx_student_subjects_subject_id
ON student_subjects (subject_id);

-- notifications: student bell queries filter by student + read status
CREATE INDEX IF NOT EXISTS idx_notifications_student_read
ON notifications ("student_id", "isRead");

-- subjects: active subject lookups
CREATE INDEX IF NOT EXISTS idx_subjects_is_active
ON subjects ("isActive");

CREATE INDEX idx_sheet_versions_sheet ON sheet_versions (sheet_id, created_at DESC);
CREATE INDEX idx_sheet_versions_parent ON sheet_versions (parent_version_id);
CREATE INDEX idx_sheet_versions_assistant ON sheet_versions (assistant_id);

-- =====================================================
-- To drop indexes later (if needed):
/*
DROP INDEX IF EXISTS idx_score_rows_student_id;
DROP INDEX IF EXISTS idx_score_cells_row_col;
DROP INDEX IF EXISTS idx_attendances_session_student;
DROP INDEX IF EXISTS idx_twofa_email_used_expires;
DROP INDEX IF EXISTS idx_student_subjects_student_id;
DROP INDEX IF EXISTS idx_student_subjects_subject_id;
DROP INDEX IF EXISTS idx_notifications_student_read;
DROP INDEX IF EXISTS idx_subjects_is_active;
*/
-- =====================================================