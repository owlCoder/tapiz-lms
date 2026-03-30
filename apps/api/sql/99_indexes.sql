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