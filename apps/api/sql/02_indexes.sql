-- ============================================================
-- 02_indexes.sql  —  All indexes
-- Run after 01_create.sql
-- Each index is justified by a real query in the codebase.
-- ============================================================

-- ── universities ─────────────────────────────────────────────
-- Lookup active universities (browse/admin queries)
CREATE INDEX IF NOT EXISTS idx_universities_active
  ON universities (is_active)
  WHERE is_active = TRUE;

-- ── faculties ────────────────────────────────────────────────
-- getFacultiesByUniversity — primary access pattern
CREATE INDEX IF NOT EXISTS idx_faculties_university
  ON faculties (university_id);

-- ── study_programs ───────────────────────────────────────────
-- findActiveByFaculty — registration dropdown (primary access pattern)
CREATE INDEX IF NOT EXISTS idx_study_programs_faculty_active
  ON study_programs (faculty_id, is_active)
  WHERE is_active = TRUE;


-- ── licenses ─────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_licenses_status_plan ON licenses (status, plan);
CREATE INDEX IF NOT EXISTS idx_licenses_bound       ON licenses (bound_type, bound_id);
CREATE INDEX IF NOT EXISTS idx_licenses_expires     ON licenses (expires_at);

-- ── departments ──────────────────────────────────────────────
-- getDepartmentsByFaculty
CREATE INDEX IF NOT EXISTS idx_departments_faculty
  ON departments (faculty_id);

-- ── chairs ───────────────────────────────────────────────────
-- getChairsByDepartment
CREATE INDEX IF NOT EXISTS idx_chairs_department
  ON chairs (department_id);

-- ── faculty_managers ─────────────────────────────────────────
-- findByFaculty — scope-isolated FM queries
CREATE INDEX IF NOT EXISTS idx_faculty_managers_faculty
  ON faculty_managers (faculty_id);

-- ── assistants ───────────────────────────────────────────────
-- Admin listing queries filter by faculty/university
CREATE INDEX IF NOT EXISTS idx_assistants_faculty
  ON assistants ("facultyId")
  WHERE "facultyId" IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_assistants_university
  ON assistants ("universityId")
  WHERE "universityId" IS NOT NULL;

-- (email UNIQUE constraint already creates an index — nothing extra needed)

-- ── subjects ─────────────────────────────────────────────────
-- findSubjectsByAssistant filters active subjects by owner
CREATE INDEX IF NOT EXISTS idx_subjects_assistant_active
  ON subjects (assistant_id, "isActive")
  WHERE "isActive" = TRUE;

-- Subject list ordered by sort_order within an assistant
CREATE INDEX IF NOT EXISTS idx_subjects_sort_order
  ON subjects (assistant_id, sort_order);

-- Browsable/filter queries that filter by academicYear
CREATE INDEX IF NOT EXISTS idx_subjects_academic_year
  ON subjects (academic_year);

-- ── students ─────────────────────────────────────────────────
-- findByIndexNumber — registration dedup check
CREATE INDEX IF NOT EXISTS idx_students_index_number
  ON students ("indexNumber");

-- Queries that filter or group by grupa
CREATE INDEX IF NOT EXISTS idx_students_grupa
  ON students (grupa);

-- Active-student filtering in admin/listing queries
CREATE INDEX IF NOT EXISTS idx_students_is_active
  ON students ("isActive");

-- Admin listing by faculty
CREATE INDEX IF NOT EXISTS idx_students_faculty
  ON students ("facultyId")
  WHERE "facultyId" IS NOT NULL;

-- FM pending-approval queue
CREATE INDEX IF NOT EXISTS idx_students_pending_approval
  ON students ("facultyId", "isApproved")
  WHERE "isApproved" = FALSE;

-- email UNIQUE already covered by a column constraint.
-- (smer, indexNumber, enrollmentYear) uniqueness is a PARTIAL unique index so that
-- rows explicitly flagged with allowDuplicateIndex = TRUE are exempt — the rare but
-- valid case of two students sharing the same index in the same direction/year.
CREATE UNIQUE INDEX IF NOT EXISTS unique_student_enrollment
  ON students (smer, "indexNumber", "enrollmentYear")
  WHERE "allowDuplicateIndex" = FALSE;

-- ── sessions ─────────────────────────────────────────────────
-- findAllBySubject + report aggregations order by sessionNumber
CREATE INDEX IF NOT EXISTS idx_sessions_subject_number
  ON sessions (subject_id, "sessionNumber");

-- findByNumberSubjectAssistantAndType / deactivateByNumberSubjectAssistantAndType —
-- per-assistant natural key lookup (supersedes idx_sessions_subject_number for that path,
-- kept alongside it rather than dropped since other queries still order by subject+number alone).
CREATE INDEX IF NOT EXISTS idx_sessions_subject_assistant_number
  ON sessions (subject_id, assistant_id, "sessionNumber");

-- findConflictingAssistantAttendance — cross-assistant attendance lock-in check,
-- joins attendances -> sessions filtered by (subject_id, sessionType, assistant_id != ?)
CREATE INDEX IF NOT EXISTS idx_sessions_subject_type_assistant
  ON sessions (subject_id, "sessionType", assistant_id);

-- findActiveBySubject — filters isActive=true + qrExpiresAt
CREATE INDEX IF NOT EXISTS idx_sessions_active_expires
  ON sessions (subject_id, "isActive", "qrExpiresAt")
  WHERE "isActive" = TRUE;

-- QR scan lookup — high-frequency point query
CREATE INDEX IF NOT EXISTS idx_sessions_qr_token
  ON sessions ("qrToken");

-- Course activity timelines and heatmaps filter by subject and creation time.
CREATE INDEX IF NOT EXISTS idx_sessions_subject_created_at
  ON sessions (subject_id, "createdAt");

-- ── attendances ──────────────────────────────────────────────
-- getStatsBySubject — groups by session with student filter
CREATE INDEX IF NOT EXISTS idx_attendances_session_stats
  ON attendances (session_id, student_id, "recordedAt");

-- Per-student attendance history, newest first
CREATE INDEX IF NOT EXISTS attendances_idx_student_id_recordedat
  ON attendances (student_id, "recordedAt" DESC);

-- Recent-activity sweeps ordered by recordedAt
CREATE INDEX IF NOT EXISTS idx_attendances_recorded_at
  ON attendances ("recordedAt" DESC);

-- ── student_subjects ─────────────────────────────────────────
-- findEnrollment(studentId, subjectId) + enrollment checker
CREATE INDEX IF NOT EXISTS idx_student_subjects_subject_student
  ON student_subjects (subject_id, student_id);

-- findStudentSubjects — lists subjects for a student
CREATE INDEX IF NOT EXISTS idx_student_subjects_student_id
  ON student_subjects (student_id);
-- NOTE: a standalone (subject_id) index is intentionally absent — the composite
-- idx_student_subjects_subject_student (subject_id, student_id) already serves
-- subject-side lookups via its leftmost prefix. See 05_dedupe_indexes.sql.

-- findSubjectStudents — lists students ordered by enrolledAt
CREATE INDEX IF NOT EXISTS idx_student_subjects_enrolled
  ON student_subjects (subject_id, "enrolledAt" DESC);

-- ── subject_assistants ───────────────────────────────────────
-- Co-assistant lookups by assistant (subject_id side covered by the UNIQUE)
CREATE INDEX IF NOT EXISTS idx_subject_assistants_assistant
  ON subject_assistants (assistant_id);

-- ── notifications ────────────────────────────────────────────
-- Primary query: all notifications for a subject ordered by date
CREATE INDEX IF NOT EXISTS idx_notif_subject
  ON notifications (subject_id, "createdAt" DESC);

-- Targeted notifications lookup (target_student_id IS NOT NULL branch)
CREATE INDEX IF NOT EXISTS idx_notif_target_student
  ON notifications (target_student_id)
  WHERE target_student_id IS NOT NULL;

-- ── notification_reads ───────────────────────────────────────
-- Per-student read status lookup (JOIN condition in getUnreadCount / findAllByStudentPaged)
CREATE INDEX IF NOT EXISTS idx_notif_read_student
  ON notification_reads (student_id);

-- ── score_sheets ─────────────────────────────────────────────
-- listBySubject — primary access pattern for sheets
CREATE INDEX IF NOT EXISTS idx_score_sheets_subject
  ON score_sheets (subject_id);

-- Sheets owned by an assistant
CREATE INDEX IF NOT EXISTS idx_score_sheets_assistant
  ON score_sheets (assistant_id);

-- ── score_columns ────────────────────────────────────────────
-- getSheetFull loads all columns for a sheet
CREATE INDEX IF NOT EXISTS idx_score_columns_sheet
  ON score_columns (sheet_id);

-- ── score_rows ───────────────────────────────────────────────
-- getSheetFull loads all rows for a sheet
CREATE INDEX IF NOT EXISTS idx_score_rows_sheet
  ON score_rows (sheet_id);

-- Partial: StudentSheetQueryService finds a student's own row
CREATE INDEX IF NOT EXISTS idx_score_rows_student_id
  ON score_rows ("studentId")
  WHERE "studentId" IS NOT NULL;

-- ── score_cells ──────────────────────────────────────────────
-- Every cell load — cells fetched by row_id
CREATE INDEX IF NOT EXISTS idx_score_cells_row
  ON score_cells (row_id);

CREATE INDEX IF NOT EXISTS idx_score_cells_column
  ON score_cells (column_id);

-- upsert conflict detection — unique (row, column) pair is already enforced by the
-- UNIQUE (row_id, column_id) table constraint (score_cells_row_id_column_id_key).
-- No separate index needed; see 05_dedupe_indexes.sql.

-- ── sheet_versions ───────────────────────────────────────────
-- Version history queries filter + order by (sheet_id, createdAt)
CREATE INDEX IF NOT EXISTS idx_sheet_versions_sheet
  ON sheet_versions (sheet_id, "createdAt");

-- ── forms ────────────────────────────────────────────────────
-- FormBaseService lists forms by assistant
CREATE INDEX IF NOT EXISTS idx_forms_assistant
  ON forms (assistant_id);
-- listForAssistant joins shares by the form's subject for co-assistant visibility
CREATE INDEX IF NOT EXISTS idx_forms_subject
  ON forms (subject_id);
-- listAll() orders by createdAt DESC — covering index avoids filesort
CREATE INDEX IF NOT EXISTS idx_forms_created_at
  ON forms ("createdAt" DESC);
-- (publicToken UNIQUE constraint already creates an index)

-- ── form_shares ──────────────────────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS form_shares_form_assistant_unique ON form_shares (form_id, assistant_id);
CREATE INDEX IF NOT EXISTS idx_form_shares_assistant ON form_shares (assistant_id);

-- ── form_questions ───────────────────────────────────────────
-- Form detail queries load questions by form_id
CREATE INDEX IF NOT EXISTS idx_form_questions_form
  ON form_questions (form_id);

-- ── form_responses ───────────────────────────────────────────
-- FormResponseService queries responses by form_id
CREATE INDEX IF NOT EXISTS idx_form_responses_form
  ON form_responses (form_id);

-- Responses are listed newest-first within one form
CREATE INDEX IF NOT EXISTS idx_form_responses_form_submitted
  ON form_responses (form_id, "submittedAt" DESC);

-- One authenticated response per (form, student); anonymous rows (student_id IS NULL) are unconstrained.
CREATE UNIQUE INDEX IF NOT EXISTS form_responses_form_student_uniq
  ON form_responses (form_id, student_id)
  WHERE student_id IS NOT NULL;

-- ── posts ────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_posts_subject         ON posts (subject_id);
CREATE INDEX IF NOT EXISTS idx_posts_subject_created ON posts (subject_id, "createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_posts_assistant       ON posts (assistant_id);
CREATE INDEX IF NOT EXISTS idx_post_attachments_post ON post_attachments (post_id);

-- ── poll_options / poll_votes ────────────────────────────────
-- poll_votes' primary key (post_id, student_id) already covers per-post/per-student
-- lookups — no separate index needed there.
CREATE INDEX IF NOT EXISTS idx_poll_options_post ON poll_options (post_id);

-- ── materials ────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_materials_subject             ON materials (subject_id);
CREATE INDEX IF NOT EXISTS idx_materials_subject_folder      ON materials (subject_id, folder);
CREATE INDEX IF NOT EXISTS idx_materials_assistant           ON materials (assistant_id);
CREATE INDEX IF NOT EXISTS idx_material_attachments_material ON material_attachments (material_id);

-- ── question_banks ───────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_question_banks_subject   ON question_banks (subject_id);
CREATE INDEX IF NOT EXISTS idx_question_banks_assistant ON question_banks (assistant_id);

-- ── question_bank_subjects ───────────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS uq_question_bank_subjects_bank_subject ON question_bank_subjects (bank_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_question_bank_subjects_subject ON question_bank_subjects (subject_id);

-- ── questions ────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_questions_bank            ON questions (bank_id);
CREATE INDEX IF NOT EXISTS idx_question_options_question ON question_options (question_id);

-- ── quizzes ──────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_quizzes_opens_closes  ON quizzes (subject_id, "opensAt", "closesAt");

-- ── quiz_questions ───────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz   ON quiz_questions (quiz_id);

-- ── quiz_attempts ────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_student      ON quiz_attempts (student_id);
-- autoSubmit + countAttempts filter na submitted — pokriva WHERE submittedAt IS NOT NULL
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_quiz_student_submitted ON quiz_attempts (quiz_id, student_id, "submittedAt");

-- ── attempt_answers ──────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_attempt_answers_attempt ON attempt_answers (attempt_id);

-- ── practical_activities ─────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_practical_activities_subject ON practical_activities (subject_id);

-- ── activity_attachments ─────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_activity_attachments_activity ON activity_attachments (activity_id);

-- ── activity_submissions ─────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_activity_submissions_activity ON activity_submissions (activity_id);

-- ── submission_files ─────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_submission_files_submission ON submission_files (submission_id);
-- "Tapiz AntiCheat" exact-match duplicate grouping (WHERE "contentHash" IS NOT NULL)
CREATE INDEX IF NOT EXISTS idx_submission_files_hash ON submission_files ("contentHash");

-- ── assistant_todos ──────────────────────────────────────────
-- listByAssistant — primary access pattern
CREATE INDEX IF NOT EXISTS idx_assistant_todos_assistant ON assistant_todos (assistant_id);

-- ── question_tags ─────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_question_tags_bank                   ON question_tags (bank_id);
CREATE INDEX IF NOT EXISTS idx_question_tag_assignments_question    ON question_tag_assignments (question_id);
CREATE INDEX IF NOT EXISTS idx_question_tag_assignments_tag         ON question_tag_assignments (tag_id);

-- ── material_public_tokens ────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_material_public_tokens_material ON material_public_tokens (material_id);
-- token lookups served by the UNIQUE (token) constraint (material_public_tokens_token_key);
-- a separate index would be redundant. See 05_dedupe_indexes.sql.
CREATE INDEX IF NOT EXISTS idx_news_posts_published ON news_posts (is_published, published_at);
CREATE INDEX IF NOT EXISTS idx_news_posts_created_at ON news_posts (created_at);

-- ── audit_logs ────────────────────────────────────────────────
-- Faculty-scoped view (faculty_manager / assistant)
CREATE INDEX IF NOT EXISTS idx_audit_faculty_created ON audit_logs (faculty_id, created_at DESC);
-- Actor-scoped lookups
CREATE INDEX IF NOT EXISTS idx_audit_actor_created   ON audit_logs (actor_id,   created_at DESC);
-- Purge cron (DELETE WHERE created_at < cutoff)
CREATE INDEX IF NOT EXISTS idx_audit_created_at      ON audit_logs (created_at DESC);

-- ── posts (scheduled release) ─────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_posts_publish_at ON posts (publish_at) WHERE publish_at IS NOT NULL;

-- ── materials (scheduled release) ────────────────────────────
CREATE INDEX IF NOT EXISTS idx_materials_publish_at ON materials (publish_at) WHERE publish_at IS NOT NULL;

-- ── office_hours_slots ────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_oh_slots_assistant  ON office_hours_slots (assistant_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_oh_slots_subject    ON office_hours_slots (subject_id)  WHERE subject_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ohs_starts          ON office_hours_slots (starts_at);
CREATE INDEX IF NOT EXISTS idx_oh_bookings_student ON office_hours_bookings (student_id);

-- ── activity_logs ─────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_activity_logs_assistant ON activity_logs (assistant_id, created_at DESC) WHERE assistant_id IS NOT NULL;

-- ── content_drafts ────────────────────────────────────────────
-- Purge cron (DELETE WHERE expires_at < NOW())
CREATE INDEX IF NOT EXISTS idx_drafts_expires_at ON content_drafts (expires_at);

-- ── documents feature ─────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_document_folders_subject   ON document_folders (subject_id);
CREATE INDEX IF NOT EXISTS idx_document_folders_parent    ON document_folders (parent_id);
CREATE INDEX IF NOT EXISTS idx_document_folders_assistant ON document_folders (assistant_id);

CREATE INDEX IF NOT EXISTS idx_documents_subject         ON documents (subject_id);
CREATE INDEX IF NOT EXISTS idx_documents_folder          ON documents (folder_id);
CREATE INDEX IF NOT EXISTS idx_documents_owner           ON documents (owner_assistant_id);
-- Lease expiry sweeps
CREATE INDEX IF NOT EXISTS idx_documents_editing_expires ON documents (editing_expires_at);

-- One share row per (document, assistant) and per (folder, assistant)
CREATE UNIQUE INDEX IF NOT EXISTS document_shares_document_assistant_unique ON document_shares (document_id, assistant_id);
CREATE UNIQUE INDEX IF NOT EXISTS document_shares_folder_assistant_unique   ON document_shares (folder_id, assistant_id);
-- "Shared with me" lookup
CREATE INDEX IF NOT EXISTS idx_document_shares_assistant ON document_shares (assistant_id);

-- ── plan_definitions ─────────────────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS plan_definitions_name_unique ON plan_definitions (name);

-- ── api_keys ─────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_api_keys_university ON api_keys ("universityId");
CREATE INDEX IF NOT EXISTS idx_api_keys_faculty    ON api_keys ("facultyId");

-- ── department_quota_allocations ──────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS department_quota_allocations_department_id_unique ON department_quota_allocations (department_id);

-- ── usage_snapshots ────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_usage_snapshots_bound_captured ON usage_snapshots (bound_type, bound_id, captured_at);

-- ── rooms / room_equipment / resources / resource_bookings ─────────────────────────────
CREATE INDEX IF NOT EXISTS idx_rooms_faculty             ON rooms (faculty_id);
CREATE INDEX IF NOT EXISTS idx_rooms_faculty_active      ON rooms (faculty_id, is_active);
CREATE INDEX IF NOT EXISTS idx_room_equipment_room       ON room_equipment (room_id);
CREATE INDEX IF NOT EXISTS idx_resources_faculty        ON resources (faculty_id);
CREATE INDEX IF NOT EXISTS idx_resources_faculty_active  ON resources (faculty_id, is_active);
CREATE INDEX IF NOT EXISTS idx_rb_resource               ON resource_bookings (resource_id);
CREATE INDEX IF NOT EXISTS idx_rb_resource_status_time    ON resource_bookings (resource_id, status, start_time);
CREATE INDEX IF NOT EXISTS idx_rb_room                   ON resource_bookings (room_id);
CREATE INDEX IF NOT EXISTS idx_rb_room_status_time       ON resource_bookings (room_id, status, start_time);
CREATE INDEX IF NOT EXISTS idx_rb_booked_by               ON resource_bookings (booked_by_user_id, booked_by_role);
-- FM approval-tab query: pending requests across the faculty's resources.
CREATE INDEX IF NOT EXISTS idx_rb_status                  ON resource_bookings (status);
CREATE INDEX IF NOT EXISTS idx_rbe_booking               ON resource_booking_equipment (booking_id);
CREATE INDEX IF NOT EXISTS idx_rbe_resource              ON resource_booking_equipment (resource_id);

-- ── timetable_versions / timetable_entries / timetable_entry_instructors /
--    timetable_change_requests / timetable_version_history ─────────────────────────────
CREATE INDEX IF NOT EXISTS idx_timetable_versions_lookup        ON timetable_versions (faculty_id, study_program_id, semester, academic_year, status);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_version_day    ON timetable_entries (version_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_room_day       ON timetable_entries (room_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_version_subject ON timetable_entries (version_id, subject_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_timetable_entry_instructor ON timetable_entry_instructors (entry_id, assistant_id);
CREATE INDEX IF NOT EXISTS idx_timetable_entry_instructors_assistant_entry ON timetable_entry_instructors (assistant_id, entry_id);
CREATE INDEX IF NOT EXISTS idx_timetable_change_requests_entry_status ON timetable_change_requests (entry_id, status);
CREATE INDEX IF NOT EXISTS idx_timetable_change_requests_requester ON timetable_change_requests (requested_by_user_id);
CREATE INDEX IF NOT EXISTS idx_timetable_version_history_version ON timetable_version_history (version_id, created_at);

-- ── student_groups / teacher_availability / room_availability / locking ────────────────
CREATE INDEX IF NOT EXISTS idx_student_groups_faculty_program ON student_groups (faculty_id, study_program_id);
CREATE INDEX IF NOT EXISTS idx_student_groups_parent          ON student_groups (parent_group_id);
CREATE INDEX IF NOT EXISTS idx_teacher_availability_assistant_day ON teacher_availability (assistant_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_room_availability_room_day     ON room_availability (room_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_student_group ON timetable_entries (student_group_id);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_locked        ON timetable_entries (version_id, is_locked);

-- ── decks feature (Tapiz Slides) ──────────────────────────────
CREATE INDEX IF NOT EXISTS idx_deck_folders_subject   ON deck_folders (subject_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_deck_folders_parent    ON deck_folders (parent_id);
CREATE INDEX IF NOT EXISTS idx_deck_folders_assistant ON deck_folders (assistant_id);

CREATE INDEX IF NOT EXISTS idx_decks_subject          ON decks (subject_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_decks_folder           ON decks (folder_id);
CREATE INDEX IF NOT EXISTS idx_decks_owner            ON decks (owner_assistant_id);
-- Lease expiry sweeps
CREATE INDEX IF NOT EXISTS idx_decks_editing_expires  ON decks (editing_expires_at);

-- One share row per (deck, assistant) and per (folder, assistant).
-- PARTIAL on purpose: a share row targets a deck XOR a folder (see deck_shares_target_check), so the
-- unused column is NULL. A non-partial index here would not match the ON CONFLICT predicate the
-- repositories use, and would diverge from what production actually has.
CREATE UNIQUE INDEX IF NOT EXISTS deck_shares_deck_assistant_unique
  ON deck_shares (deck_id, assistant_id) WHERE deck_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS deck_shares_folder_assistant_unique
  ON deck_shares (folder_id, assistant_id) WHERE folder_id IS NOT NULL;
-- "Shared with me" lookup
CREATE INDEX IF NOT EXISTS idx_deck_shares_assistant  ON deck_shares (assistant_id);

-- ── data-quality remediation ────────────────────────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS uq_dq_remediation_scope_idempotency
  ON data_quality_remediation_runs (
    COALESCE(university_id, 0), COALESCE(faculty_id, 0), idempotency_key
  );
CREATE INDEX IF NOT EXISTS idx_dq_remediation_runs_scope_created
  ON data_quality_remediation_runs (university_id, faculty_id, created_at);
CREATE INDEX IF NOT EXISTS idx_dq_remediation_runs_status
  ON data_quality_remediation_runs (status);
CREATE INDEX IF NOT EXISTS idx_dq_remediation_runs_status_lease
  ON data_quality_remediation_runs (status, lease_until);
CREATE INDEX IF NOT EXISTS idx_dq_remediation_items_run_status
  ON data_quality_remediation_items (run_id, status);
CREATE INDEX IF NOT EXISTS idx_dq_remediation_items_exception
  ON data_quality_remediation_items (exception_id);

-- ── API usage and soft quotas ───────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_api_usage_hourly_scope_time
  ON api_usage_hourly (university_id, faculty_id, bucket_start DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_hourly_key_time
  ON api_usage_hourly (api_key_id, bucket_start DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_hourly_operation_time
  ON api_usage_hourly (operation_id, bucket_start DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_alerts_key_created
  ON api_usage_alerts (api_key_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_alerts_unacknowledged
  ON api_usage_alerts (created_at DESC) WHERE acknowledged_at IS NULL;

-- ── webhooks and transactional outbox ──────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_webhook_endpoints_scope_active
  ON webhook_endpoints (university_id, faculty_id, active);
CREATE INDEX IF NOT EXISTS idx_webhook_subscriptions_event_active
  ON webhook_subscriptions (event_type, active);
CREATE INDEX IF NOT EXISTS idx_outbox_events_pending
  ON outbox_events (published_at, created_at) WHERE published_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_queue
  ON webhook_deliveries (status, next_attempt_at, locked_until);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_endpoint_created
  ON webhook_deliveries (endpoint_id, created_at DESC);

-- ── SIS/ERP synchronization ─────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_sis_connectors_faculty_active
  ON sis_connectors (faculty_id, is_active);
CREATE INDEX IF NOT EXISTS idx_sis_entity_mappings_connector_entity
  ON sis_entity_mappings (connector_id, entity_type);
CREATE INDEX IF NOT EXISTS idx_sis_sync_runs_connector_created
  ON sis_sync_runs (connector_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_sis_sync_runs_active
  ON sis_sync_runs (connector_id) WHERE status IN ('queued', 'running');
CREATE INDEX IF NOT EXISTS idx_sis_sync_items_run
  ON sis_sync_items (run_id);
CREATE INDEX IF NOT EXISTS idx_sis_sync_conflicts_connector_status
  ON sis_sync_conflicts (connector_id, status, created_at DESC);

-- ── course design workspace ─────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_course_designs_draft_updated
  ON course_designs (draft_updated_at);
