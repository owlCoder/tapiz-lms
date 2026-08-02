-- ============================================================================
-- 2026-08-02 — Enable timetable / rooms / resource booking in PRODUCTION.
--
-- Supersedes the "do not apply" status of 2026-07-26_timetable_deferred.sql.
-- That file was held back because the feature was switched off in the UI. As of
-- the 2026-08-01/02 work both gates are gone: AppRoutes.tsx mounts the real
-- <FMTimetablePage /> / <MyTimetablePage /> instead of the *Unavailable pages,
-- and navConfig.ts no longer carries `disabled: true`, so timetable and
-- resource-booking are reachable by every faculty manager and assistant. The 13
-- tables must exist in prod or those screens fail on first load.
--
-- DO NOT USE 2026-07-26_timetable_deferred.sql — it has drifted. Its definitions
-- for resource_bookings, timetable_versions, timetable_entries,
-- timetable_change_requests, timetable_version_history, teacher_availability and
-- room_availability no longer match the Drizzle schema (thesis-defence booking
-- fields, occurrence_key, snapshot_json, etc. were added after it was written).
-- This file was generated from the live dev database on 2026-08-02, which the
-- three-way check confirmed is column-for-column identical to the Drizzle schema.
--
-- STRICTLY ADDITIVE. Creates 13 new tables + their indexes. No DROP, no ALTER of
-- an existing table, no UPDATE, no DELETE. It does not touch a single row or
-- column that exists in production today, so no existing data can be lost.
--
-- Idempotent: IF NOT EXISTS throughout — safe to re-run.
--
-- DEV: no action needed. Dev already has all 13 tables, every column and every
-- index (verified against the live dev database 2026-08-02). Running this file
-- against dev is a harmless no-op.
--
-- Prerequisites, all verified present in prod on 2026-08-02:
--   faculties, study_programs, assistants, subjects
-- ============================================================================

BEGIN;

-- ── Tables ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS rooms (
  id SERIAL PRIMARY KEY,
  faculty_id INTEGER NOT NULL,
  name VARCHAR(200) NOT NULL,
  room_type VARCHAR(20) NOT NULL DEFAULT 'classroom',
  capacity INTEGER,
  description TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT rooms_faculty_id_fkey FOREIGN KEY (faculty_id) REFERENCES faculties(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS room_equipment (
  id SERIAL PRIMARY KEY,
  room_id INTEGER NOT NULL,
  name VARCHAR(200) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  note TEXT NOT NULL DEFAULT '',
  CONSTRAINT room_equipment_room_id_fkey FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS resources (
  id SERIAL PRIMARY KEY,
  faculty_id INTEGER NOT NULL,
  name VARCHAR(200) NOT NULL,
  equipment_type VARCHAR(50) NOT NULL DEFAULT '',
  capacity INTEGER,
  description TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT resources_faculty_id_fkey FOREIGN KEY (faculty_id) REFERENCES faculties(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS resource_bookings (
  id SERIAL PRIMARY KEY,
  room_id INTEGER,
  resource_id INTEGER,
  booked_by_user_id INTEGER,
  booked_by_role VARCHAR(20) NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed',
  booking_type VARCHAR(20) NOT NULL DEFAULT 'lecture',
  purpose TEXT NOT NULL DEFAULT '',
  candidate_name VARCHAR(200),
  mentor_name VARCHAR(200),
  thesis_title VARCHAR(300),
  guest_name VARCHAR(200),
  guest_email VARCHAR(150),
  department_id INTEGER,
  chair_id INTEGER,
  study_program_id INTEGER,
  contact_email VARCHAR(150) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  cancelled_at TIMESTAMPTZ,
  decided_at TIMESTAMPTZ,
  CONSTRAINT resource_bookings_resource_id_fkey FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE CASCADE,
  CONSTRAINT resource_bookings_room_id_fkey FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  CONSTRAINT chk_rb_exactly_one_target CHECK ((((room_id IS NOT NULL) AND (resource_id IS NULL)) OR ((room_id IS NULL) AND (resource_id IS NOT NULL))))
);

CREATE TABLE IF NOT EXISTS resource_booking_equipment (
  id SERIAL PRIMARY KEY,
  booking_id INTEGER NOT NULL,
  resource_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT resource_booking_equipment_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES resource_bookings(id) ON DELETE CASCADE,
  CONSTRAINT resource_booking_equipment_resource_id_fkey FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS timetable_versions (
  id SERIAL PRIMARY KEY,
  faculty_id INTEGER NOT NULL,
  study_program_id INTEGER NOT NULL,
  semester INTEGER NOT NULL,
  academic_year VARCHAR(9) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  label VARCHAR(200) NOT NULL DEFAULT '',
  generated_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  created_by_user_id INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT timetable_versions_faculty_id_fkey FOREIGN KEY (faculty_id) REFERENCES faculties(id) ON DELETE CASCADE,
  CONSTRAINT timetable_versions_study_program_id_fkey FOREIGN KEY (study_program_id) REFERENCES study_programs(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS student_groups (
  id SERIAL PRIMARY KEY,
  faculty_id INTEGER NOT NULL,
  study_program_id INTEGER NOT NULL,
  name VARCHAR(100) NOT NULL,
  parent_group_id INTEGER,
  student_count INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT student_groups_faculty_id_fkey FOREIGN KEY (faculty_id) REFERENCES faculties(id) ON DELETE CASCADE,
  CONSTRAINT student_groups_parent_group_id_fkey FOREIGN KEY (parent_group_id) REFERENCES student_groups(id) ON DELETE SET NULL,
  CONSTRAINT student_groups_study_program_id_fkey FOREIGN KEY (study_program_id) REFERENCES study_programs(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS timetable_entries (
  id SERIAL PRIMARY KEY,
  version_id INTEGER NOT NULL,
  subject_id INTEGER NOT NULL,
  room_id INTEGER,
  day_of_week INTEGER NOT NULL,
  start_time TIME WITHOUT TIME ZONE NOT NULL,
  end_time TIME WITHOUT TIME ZONE NOT NULL,
  session_type VARCHAR(30) NOT NULL DEFAULT 'lecture',
  group_label VARCHAR(100) NOT NULL DEFAULT '',
  parity_week VARCHAR(10) NOT NULL DEFAULT 'all',
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_locked BOOLEAN NOT NULL DEFAULT false,
  locked_by_user_id INTEGER,
  locked_at TIMESTAMPTZ,
  student_group_id INTEGER,
  occurrence_key VARCHAR(120) NOT NULL DEFAULT '',
  CONSTRAINT timetable_entries_room_id_fkey FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE SET NULL,
  CONSTRAINT timetable_entries_student_group_id_fkey FOREIGN KEY (student_group_id) REFERENCES student_groups(id) ON DELETE SET NULL,
  CONSTRAINT timetable_entries_subject_id_fkey FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT timetable_entries_version_id_fkey FOREIGN KEY (version_id) REFERENCES timetable_versions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS timetable_entry_instructors (
  id SERIAL PRIMARY KEY,
  entry_id INTEGER NOT NULL,
  assistant_id INTEGER NOT NULL,
  CONSTRAINT timetable_entry_instructors_assistant_id_fkey FOREIGN KEY (assistant_id) REFERENCES assistants(id) ON DELETE CASCADE,
  CONSTRAINT timetable_entry_instructors_entry_id_fkey FOREIGN KEY (entry_id) REFERENCES timetable_entries(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS timetable_change_requests (
  id SERIAL PRIMARY KEY,
  entry_id INTEGER NOT NULL,
  requested_by_user_id INTEGER NOT NULL,
  requested_by_role VARCHAR(20) NOT NULL DEFAULT 'assistant',
  change_type VARCHAR(30) NOT NULL,
  proposed_instructor_id INTEGER,
  proposed_room_id INTEGER,
  proposed_day_of_week INTEGER,
  proposed_start_time TIME WITHOUT TIME ZONE,
  proposed_end_time TIME WITHOUT TIME ZONE,
  reason TEXT NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  decided_by_user_id INTEGER,
  decided_at TIMESTAMPTZ,
  decision_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT timetable_change_requests_entry_id_fkey FOREIGN KEY (entry_id) REFERENCES timetable_entries(id) ON DELETE CASCADE,
  CONSTRAINT timetable_change_requests_proposed_instructor_id_fkey FOREIGN KEY (proposed_instructor_id) REFERENCES assistants(id) ON DELETE SET NULL,
  CONSTRAINT timetable_change_requests_proposed_room_id_fkey FOREIGN KEY (proposed_room_id) REFERENCES rooms(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS timetable_version_history (
  id SERIAL PRIMARY KEY,
  version_id INTEGER NOT NULL,
  changed_by_user_id INTEGER,
  change_summary TEXT NOT NULL DEFAULT '',
  snapshot_json JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT timetable_version_history_version_id_fkey FOREIGN KEY (version_id) REFERENCES timetable_versions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS teacher_availability (
  id SERIAL PRIMARY KEY,
  assistant_id INTEGER NOT NULL,
  day_of_week INTEGER NOT NULL,
  start_time TIME WITHOUT TIME ZONE NOT NULL,
  end_time TIME WITHOUT TIME ZONE NOT NULL,
  kind VARCHAR(20) NOT NULL DEFAULT 'unavailable',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT teacher_availability_assistant_id_fkey FOREIGN KEY (assistant_id) REFERENCES assistants(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS room_availability (
  id SERIAL PRIMARY KEY,
  room_id INTEGER NOT NULL,
  day_of_week INTEGER NOT NULL,
  start_time TIME WITHOUT TIME ZONE NOT NULL,
  end_time TIME WITHOUT TIME ZONE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT room_availability_room_id_fkey FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

-- ── Indexes ─────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_rooms_faculty ON public.rooms USING btree (faculty_id);
CREATE INDEX IF NOT EXISTS idx_rooms_faculty_active ON public.rooms USING btree (faculty_id, is_active);
CREATE INDEX IF NOT EXISTS idx_room_equipment_room ON public.room_equipment USING btree (room_id);
CREATE INDEX IF NOT EXISTS idx_resources_faculty ON public.resources USING btree (faculty_id);
CREATE INDEX IF NOT EXISTS idx_resources_faculty_active ON public.resources USING btree (faculty_id, is_active);
CREATE INDEX IF NOT EXISTS idx_rb_booked_by ON public.resource_bookings USING btree (booked_by_user_id, booked_by_role);
CREATE INDEX IF NOT EXISTS idx_rb_resource ON public.resource_bookings USING btree (resource_id);
CREATE INDEX IF NOT EXISTS idx_rb_resource_status_time ON public.resource_bookings USING btree (resource_id, status, start_time);
CREATE INDEX IF NOT EXISTS idx_rb_room ON public.resource_bookings USING btree (room_id);
CREATE INDEX IF NOT EXISTS idx_rb_room_status_time ON public.resource_bookings USING btree (room_id, status, start_time);
CREATE INDEX IF NOT EXISTS idx_rb_status ON public.resource_bookings USING btree (status);
CREATE INDEX IF NOT EXISTS idx_rbe_booking ON public.resource_booking_equipment USING btree (booking_id);
CREATE INDEX IF NOT EXISTS idx_rbe_resource ON public.resource_booking_equipment USING btree (resource_id);
CREATE INDEX IF NOT EXISTS idx_timetable_versions_lookup ON public.timetable_versions USING btree (faculty_id, study_program_id, semester, academic_year, status);
CREATE INDEX IF NOT EXISTS idx_student_groups_faculty_program ON public.student_groups USING btree (faculty_id, study_program_id);
CREATE INDEX IF NOT EXISTS idx_student_groups_parent ON public.student_groups USING btree (parent_group_id);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_locked ON public.timetable_entries USING btree (version_id, is_locked);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_room_day ON public.timetable_entries USING btree (room_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_student_group ON public.timetable_entries USING btree (student_group_id);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_version_day ON public.timetable_entries USING btree (version_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_version_subject ON public.timetable_entries USING btree (version_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_timetable_entry_instructors_assistant_entry ON public.timetable_entry_instructors USING btree (assistant_id, entry_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_timetable_entry_instructor ON public.timetable_entry_instructors USING btree (entry_id, assistant_id);
CREATE INDEX IF NOT EXISTS idx_timetable_change_requests_entry_status ON public.timetable_change_requests USING btree (entry_id, status);
CREATE INDEX IF NOT EXISTS idx_timetable_change_requests_requester ON public.timetable_change_requests USING btree (requested_by_user_id);
CREATE INDEX IF NOT EXISTS idx_timetable_version_history_version ON public.timetable_version_history USING btree (version_id, created_at);
CREATE INDEX IF NOT EXISTS idx_teacher_availability_assistant_day ON public.teacher_availability USING btree (assistant_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_room_availability_room_day ON public.room_availability USING btree (room_id, day_of_week);

-- ── Gate ────────────────────────────────────────────────────────────────────
-- Aborts the transaction if any of the 13 tables is missing afterwards.

DO $$
DECLARE
  missing TEXT;
BEGIN
  SELECT string_agg(t, ', ') INTO missing
  FROM unnest(ARRAY[
    'rooms','room_equipment','room_availability','resources','resource_bookings',
    'resource_booking_equipment','student_groups','teacher_availability',
    'timetable_versions','timetable_entries','timetable_entry_instructors',
    'timetable_change_requests','timetable_version_history'
  ]) AS t
  WHERE to_regclass('public.' || t) IS NULL;

  IF missing IS NOT NULL THEN
    RAISE EXCEPTION 'timetable migration incomplete, missing tables: %', missing;
  END IF;
END $$;

COMMIT;
