-- ============================================================================
-- Deferred: timetable / rooms / resource booking — companion to
-- 2026-07-26_pre_deploy_prod.sql (PART C).
--
-- NOT part of the 2026-07-26 production deploy. The timetable feature is
-- disabled in the UI, so these tables stay out of production until it is ready.
-- Run this file at that point; it is additive and IF NOT EXISTS throughout, so
-- it is safe to re-run and cannot affect existing data.
--
-- Prerequisite: 2026-07-26_pre_deploy_prod.sql must already be applied
-- (subjects.study_program_id is referenced by the generate-version flow, and
-- student_groups references study_programs, which already exists in prod).
-- ============================================================================


CREATE TABLE IF NOT EXISTS rooms (
  id           SERIAL       PRIMARY KEY,
  faculty_id   INTEGER      NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  name         VARCHAR(200) NOT NULL,
  room_type    VARCHAR(20)  NOT NULL DEFAULT 'classroom', -- classroom | lecture_hall | lab | office | defense_hall
  capacity     INTEGER,
  description  TEXT         NOT NULL DEFAULT '',
  is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_equipment (
  id        SERIAL       PRIMARY KEY,
  room_id   INTEGER      NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  name      VARCHAR(200) NOT NULL,
  quantity  INTEGER      NOT NULL DEFAULT 1,
  note      TEXT         NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS resources (
  id             SERIAL       PRIMARY KEY,
  faculty_id     INTEGER      NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  name           VARCHAR(200) NOT NULL,
  equipment_type VARCHAR(50)  NOT NULL DEFAULT '', -- free-text category, e.g. "VR", "camera", "AV"
  capacity       INTEGER,
  description    TEXT         NOT NULL DEFAULT '',
  is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resource_bookings (
  id                 SERIAL       PRIMARY KEY,
  room_id            INTEGER      REFERENCES rooms(id) ON DELETE CASCADE,
  resource_id        INTEGER      REFERENCES resources(id) ON DELETE CASCADE,
  booked_by_user_id  INTEGER,
  booked_by_role     VARCHAR(20)  NOT NULL, -- assistant | faculty_manager
  start_time         TIMESTAMPTZ  NOT NULL,
  end_time           TIMESTAMPTZ  NOT NULL,
  status             VARCHAR(20)  NOT NULL DEFAULT 'confirmed', -- pending | confirmed | rejected | cancelled
  booking_type       VARCHAR(20)  NOT NULL DEFAULT 'lecture', -- lecture | exercise | meeting | defense | other
  purpose            TEXT         NOT NULL DEFAULT '',
  candidate_name     VARCHAR(200),
  mentor_name        VARCHAR(200),
  thesis_title       VARCHAR(300),
  guest_name         VARCHAR(200),
  guest_email        VARCHAR(150),
  department_id      INTEGER,
  chair_id           INTEGER,
  study_program_id   INTEGER,
  contact_email      VARCHAR(150) NOT NULL DEFAULT '',
  created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  cancelled_at       TIMESTAMPTZ,
  decided_at         TIMESTAMPTZ,
  CONSTRAINT chk_rb_exactly_one_target CHECK (
    (room_id IS NOT NULL AND resource_id IS NULL) OR (room_id IS NULL AND resource_id IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS resource_booking_equipment (
  id          SERIAL  PRIMARY KEY,
  booking_id  INTEGER NOT NULL REFERENCES resource_bookings(id) ON DELETE CASCADE,
  resource_id INTEGER NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  quantity    INTEGER NOT NULL DEFAULT 1
);

-- ── timetable_versions / timetable_entries / timetable_entry_instructors /
--    timetable_change_requests / timetable_version_history ───────────────────────────────
-- Timetable (raspored nastave) feature: a weekly recurring class-schedule template, separate
-- from `sessions` (concrete per-occurrence attendance/QR events). `timetable_entries.start_time`/
-- `end_time` are TIME (not TIMESTAMPTZ) since they repeat weekly. Only one `published` version
-- may exist per (faculty_id, study_program_id, semester, academic_year) tuple at a time —
-- enforced at the service level (TimetableService.publishVersion), not a DB constraint.
CREATE TABLE IF NOT EXISTS timetable_versions (
  id                 SERIAL       PRIMARY KEY,
  faculty_id         INTEGER      NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  study_program_id   INTEGER      NOT NULL REFERENCES study_programs(id) ON DELETE CASCADE,
  semester           INTEGER      NOT NULL,
  academic_year      VARCHAR(9)   NOT NULL,
  status             VARCHAR(20)  NOT NULL DEFAULT 'draft', -- draft | published | archived
  label              VARCHAR(200) NOT NULL DEFAULT '',
  generated_at       TIMESTAMPTZ,
  published_at       TIMESTAMPTZ,
  created_by_user_id INTEGER,
  created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Structured student-group hierarchy: a session assigned to a parent group blocks all
-- descendant groups at that slot, and vice versa — enforced in the solver's candidate and
-- constraint generation, not by a DB constraint. Defined ahead of timetable_entries because
-- that table carries an optional FK to it.
CREATE TABLE IF NOT EXISTS student_groups (
  id               SERIAL       PRIMARY KEY,
  faculty_id       INTEGER      NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  study_program_id INTEGER      NOT NULL REFERENCES study_programs(id) ON DELETE CASCADE,
  name             VARCHAR(100) NOT NULL,
  parent_group_id  INTEGER      REFERENCES student_groups(id) ON DELETE SET NULL,
  student_count    INTEGER,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timetable_entries (
  id            SERIAL       PRIMARY KEY,
  version_id    INTEGER      NOT NULL REFERENCES timetable_versions(id) ON DELETE CASCADE,
  subject_id    INTEGER      NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  room_id       INTEGER      REFERENCES rooms(id) ON DELETE SET NULL,
  day_of_week   INTEGER      NOT NULL, -- 1 (Monday) - 7 (Sunday)
  start_time    TIME         NOT NULL,
  end_time      TIME         NOT NULL,
  session_type  VARCHAR(30)  NOT NULL DEFAULT 'lecture', -- lecture | exercise_computer | exercise_auditory | other
  group_label   VARCHAR(100) NOT NULL DEFAULT '',
  parity_week   VARCHAR(10)  NOT NULL DEFAULT 'all', -- all | odd | even
  note          TEXT         NOT NULL DEFAULT '',
  -- Locking: MILP-generated entries the faculty manager pins so regeneration never moves them.
  is_locked         BOOLEAN      NOT NULL DEFAULT FALSE,
  locked_by_user_id INTEGER,
  locked_at         TIMESTAMPTZ,
  -- Optional structured group link. Nullable, coexisting with the free-text group_label above
  -- for entries not yet migrated to a structured student_groups row.
  student_group_id  INTEGER      REFERENCES student_groups(id) ON DELETE SET NULL,
  -- Solver occurrence this entry came from; regeneration matches locks on this instead of
  -- re-deriving a key from the editable free-text group_label. Empty for hand-created entries.
  occurrence_key    VARCHAR(120) NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timetable_entry_instructors (
  id           SERIAL  PRIMARY KEY,
  entry_id     INTEGER NOT NULL REFERENCES timetable_entries(id) ON DELETE CASCADE,
  assistant_id INTEGER NOT NULL REFERENCES assistants(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS timetable_change_requests (
  id                     SERIAL       PRIMARY KEY,
  entry_id               INTEGER      NOT NULL REFERENCES timetable_entries(id) ON DELETE CASCADE,
  requested_by_user_id   INTEGER      NOT NULL,
  requested_by_role      VARCHAR(20)  NOT NULL DEFAULT 'assistant',
  change_type            VARCHAR(30)  NOT NULL, -- swap_instructor | change_room | change_time | cancel_entry | other
  proposed_instructor_id INTEGER      REFERENCES assistants(id) ON DELETE SET NULL,
  proposed_room_id       INTEGER      REFERENCES rooms(id) ON DELETE SET NULL,
  proposed_day_of_week   INTEGER,
  proposed_start_time    TIME,
  proposed_end_time      TIME,
  reason                 TEXT         NOT NULL DEFAULT '',
  status                 VARCHAR(20)  NOT NULL DEFAULT 'pending', -- pending | approved | rejected
  decided_by_user_id     INTEGER,
  decided_at             TIMESTAMPTZ,
  decision_note          TEXT         NOT NULL DEFAULT '',
  created_at             TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timetable_version_history (
  id                SERIAL      PRIMARY KEY,
  version_id        INTEGER     NOT NULL REFERENCES timetable_versions(id) ON DELETE CASCADE,
  changed_by_user_id INTEGER,
  change_summary    TEXT        NOT NULL DEFAULT '',
  snapshot_json     JSONB       NOT NULL DEFAULT '[]',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── teacher_availability / room_availability ───────────────────────────────────────────────
-- MILP timetable-generation support: per-teacher/per-room availability windows the solver
-- prunes candidates against before ever building the model. (The student-group hierarchy that
-- completes this set is defined above, ahead of timetable_entries, which references it.)
CREATE TABLE IF NOT EXISTS teacher_availability (
  id            SERIAL      PRIMARY KEY,
  assistant_id  INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  day_of_week   INTEGER     NOT NULL, -- 1 (Monday) - 7 (Sunday)
  start_time    TIME        NOT NULL,
  end_time      TIME        NOT NULL,
  kind          VARCHAR(20) NOT NULL DEFAULT 'unavailable', -- unavailable | preferred | avoid
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_availability (
  id          SERIAL      PRIMARY KEY,
  room_id     INTEGER     NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  day_of_week INTEGER     NOT NULL, -- 1 (Monday) - 7 (Sunday)
  start_time  TIME        NOT NULL,
  end_time    TIME        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);



-- ── indexes ─────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_rooms_faculty              ON rooms (faculty_id);
CREATE INDEX IF NOT EXISTS idx_rooms_faculty_active       ON rooms (faculty_id, is_active);
CREATE INDEX IF NOT EXISTS idx_room_equipment_room        ON room_equipment (room_id);
CREATE INDEX IF NOT EXISTS idx_resources_faculty          ON resources (faculty_id);
CREATE INDEX IF NOT EXISTS idx_resources_faculty_active   ON resources (faculty_id, is_active);
CREATE INDEX IF NOT EXISTS idx_rb_resource                ON resource_bookings (resource_id);
CREATE INDEX IF NOT EXISTS idx_rb_resource_status_time    ON resource_bookings (resource_id, status, start_time);
CREATE INDEX IF NOT EXISTS idx_rb_room                    ON resource_bookings (room_id);
CREATE INDEX IF NOT EXISTS idx_rb_room_status_time        ON resource_bookings (room_id, status, start_time);
CREATE INDEX IF NOT EXISTS idx_rb_booked_by               ON resource_bookings (booked_by_user_id, booked_by_role);
CREATE INDEX IF NOT EXISTS idx_rb_status                  ON resource_bookings (status);
CREATE INDEX IF NOT EXISTS idx_rbe_booking                ON resource_booking_equipment (booking_id);
CREATE INDEX IF NOT EXISTS idx_rbe_resource               ON resource_booking_equipment (resource_id);
CREATE INDEX IF NOT EXISTS idx_timetable_versions_lookup         ON timetable_versions (faculty_id, study_program_id, semester, academic_year, status);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_version_day     ON timetable_entries (version_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_room_day        ON timetable_entries (room_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_version_subject ON timetable_entries (version_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_locked          ON timetable_entries (version_id, is_locked);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_student_group   ON timetable_entries (student_group_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_timetable_entry_instructor  ON timetable_entry_instructors (entry_id, assistant_id);
CREATE INDEX IF NOT EXISTS idx_timetable_entry_instructors_assistant_entry ON timetable_entry_instructors (assistant_id, entry_id);
CREATE INDEX IF NOT EXISTS idx_timetable_change_requests_entry_status ON timetable_change_requests (entry_id, status);
CREATE INDEX IF NOT EXISTS idx_timetable_change_requests_requester   ON timetable_change_requests (requested_by_user_id);
CREATE INDEX IF NOT EXISTS idx_timetable_version_history_version     ON timetable_version_history (version_id, created_at);
CREATE INDEX IF NOT EXISTS idx_student_groups_faculty_program  ON student_groups (faculty_id, study_program_id);
CREATE INDEX IF NOT EXISTS idx_student_groups_parent           ON student_groups (parent_group_id);
CREATE INDEX IF NOT EXISTS idx_teacher_availability_assistant_day ON teacher_availability (assistant_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_room_availability_room_day      ON room_availability (room_id, day_of_week);
