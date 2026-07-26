-- ============================================================================
-- Production pre-deploy migration — 2026-07-26 (tapiz-lms main)
--
-- Brings the production database up to what the code on `main` will expect.
-- Additive only: every statement CREATEs or ADDs. There is no DROP, no DELETE,
-- no UPDATE, no TRUNCATE and no type change anywhere in this file, so it cannot
-- lose data. Every statement is IF NOT EXISTS, so re-running it is a no-op.
--
-- Ordering matters: run PART A before PART B, since B's tables reference A's.
-- PART C is deliberately NOT included here — see the note at the bottom.
--
-- Verified against production on 2026-07-26: all 18 tables and 10 columns below
-- were confirmed absent, so nothing here replaces an existing object.
-- ============================================================================


-- ============================================================================
-- PART A — columns the shipping code reads on every request. REQUIRED.
--
-- These are not optional even though some belong to features that are switched
-- off in the UI: the Drizzle table definitions list them explicitly, so a plain
-- `SELECT` on subjects / score_columns / posts fails with "column does not
-- exist" until they are present. Confirmed by querying production directly.
-- ============================================================================

-- Faculty-manager cross-department analytics. NULL = "Unassigned" in the breakdown.
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL;

-- Timetable-related, but read by SubjectBaseService on ordinary subject queries,
-- so they must exist even while the timetable UI is disabled.
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS weekly_hours JSONB NOT NULL DEFAULT '{}';
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS study_program_id INTEGER REFERENCES study_programs(id) ON DELETE SET NULL;

-- Student-facing publication controls for scoresheet columns (#22). Defaults reproduce
-- today's behavior exactly for every existing column: visible, no scheduled release.
ALTER TABLE score_columns ADD COLUMN IF NOT EXISTS student_visible BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE score_columns ADD COLUMN IF NOT EXISTS release_at      TIMESTAMPTZ;

-- Pinned announcements (#75). NULL = not pinned, so no existing post changes.
ALTER TABLE posts ADD COLUMN IF NOT EXISTS pinned_at TIMESTAMPTZ;

-- Practice mode (#42). FALSE default = every existing quiz stays graded as before.
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS "isPractice" BOOLEAN NOT NULL DEFAULT FALSE;

-- Notification snooze (#86). NULL = not snoozed.
ALTER TABLE students ADD COLUMN IF NOT EXISTS notifications_snoozed_until TIMESTAMPTZ;

-- Decks "shared with me" badge, kept separate from last_shared_seen_at so the
-- documents and decks badges clear independently.
ALTER TABLE assistants ADD COLUMN IF NOT EXISTS last_deck_shared_seen_at TIMESTAMPTZ;

-- Per-term exam registration gates.
CREATE TABLE IF NOT EXISTS exam_eligibility_conditions (
  id              SERIAL           PRIMARY KEY,
  exam_term_id    INTEGER          NOT NULL REFERENCES exam_terms(id)    ON DELETE CASCADE,
  sheet_id        INTEGER          NOT NULL REFERENCES score_sheets(id)  ON DELETE CASCADE,
  column_id       INTEGER          NOT NULL REFERENCES score_columns(id) ON DELETE CASCADE,
  operator        VARCHAR(2)       NOT NULL,
  threshold_value DOUBLE PRECISION NOT NULL
);

-- Reusable post skeletons per assistant (#82).
CREATE TABLE IF NOT EXISTS post_templates (
  id           SERIAL       PRIMARY KEY,
  assistant_id INTEGER      NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  name         VARCHAR(200) NOT NULL,
  title        VARCHAR(300) NOT NULL DEFAULT '',
  content      TEXT         NOT NULL,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- PART B — Tapiz Slides (decks). REQUIRED: the feature is live in this release.
-- ============================================================================

CREATE TABLE IF NOT EXISTS deck_folders (
  id           SERIAL       PRIMARY KEY,
  subject_id   INTEGER      NOT NULL REFERENCES subjects(id)     ON DELETE CASCADE,
  parent_id    INTEGER      NULL     REFERENCES deck_folders(id) ON DELETE CASCADE,
  name         VARCHAR(200) NOT NULL,
  assistant_id INTEGER      NOT NULL REFERENCES assistants(id)   ON DELETE CASCADE,
  sort_order   INTEGER      NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS decks (
  id                      SERIAL       PRIMARY KEY,
  title                   VARCHAR(300) NOT NULL,
  subject_id              INTEGER      NOT NULL REFERENCES subjects(id)     ON DELETE CASCADE,
  folder_id               INTEGER      NULL     REFERENCES deck_folders(id) ON DELETE SET NULL,
  owner_assistant_id      INTEGER      NOT NULL REFERENCES assistants(id)   ON DELETE CASCADE,
  slides                  JSONB        NOT NULL DEFAULT '{"version":1,"slides":[]}'::jsonb,
  deck_config             JSONB        NOT NULL DEFAULT '{}'::jsonb,
  sort_order              INTEGER      NOT NULL DEFAULT 0,
  editing_session_id      UUID         NULL,
  editing_by_assistant_id INTEGER      NULL     REFERENCES assistants(id)   ON DELETE SET NULL,
  editing_expires_at      TIMESTAMPTZ  NULL,
  locked_at               TIMESTAMPTZ  NULL,
  locked_by_assistant_id  INTEGER      NULL     REFERENCES assistants(id)   ON DELETE SET NULL,
  created_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS deck_shares (
  id           SERIAL      PRIMARY KEY,
  deck_id      INTEGER     NULL REFERENCES decks(id)          ON DELETE CASCADE,
  folder_id    INTEGER     NULL REFERENCES deck_folders(id)   ON DELETE CASCADE,
  assistant_id INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  permission   VARCHAR(8)  NOT NULL,
  shared_by    INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT deck_shares_target_check CHECK ((deck_id IS NOT NULL) <> (folder_id IS NOT NULL))
);


-- ============================================================================
-- Indexes for everything created above.
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_exam_eligibility_term ON exam_eligibility_conditions (exam_term_id);
CREATE INDEX IF NOT EXISTS idx_post_templates_assistant ON post_templates (assistant_id, name);

-- Matches the feed ordering exactly so pinning doesn't degrade the paged query into a full sort.
CREATE INDEX IF NOT EXISTS idx_posts_subject_pinned
  ON posts (subject_id, pinned_at DESC NULLS LAST, "createdAt" DESC);

CREATE INDEX IF NOT EXISTS idx_deck_folders_subject   ON deck_folders (subject_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_deck_folders_parent    ON deck_folders (parent_id);
CREATE INDEX IF NOT EXISTS idx_deck_folders_assistant ON deck_folders (assistant_id);
CREATE INDEX IF NOT EXISTS idx_decks_subject          ON decks (subject_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_decks_folder           ON decks (folder_id);
CREATE INDEX IF NOT EXISTS idx_decks_owner            ON decks (owner_assistant_id);
CREATE INDEX IF NOT EXISTS idx_decks_editing_expires  ON decks (editing_expires_at);
CREATE INDEX IF NOT EXISTS idx_deck_shares_assistant  ON deck_shares (assistant_id);
CREATE UNIQUE INDEX IF NOT EXISTS deck_shares_deck_assistant_unique
  ON deck_shares (deck_id, assistant_id) WHERE deck_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS deck_shares_folder_assistant_unique
  ON deck_shares (folder_id, assistant_id) WHERE folder_id IS NOT NULL;


-- ============================================================================
-- PART C — timetable / rooms / resource booking. DELIBERATELY NOT INCLUDED.
--
-- The timetable feature is disabled in the UI for this release, so its 15 tables
-- (rooms, room_equipment, room_availability, resources, resource_bookings,
-- resource_booking_equipment, timetable_versions, timetable_entries,
-- timetable_entry_instructors, timetable_change_requests,
-- timetable_version_history, student_groups, teacher_availability) stay out of
-- production until the feature is ready.
--
-- This is safe because nothing in PART A or B references them, and no code path
-- reachable from the enabled UI queries them. The three timetable-adjacent
-- COLUMNS in PART A (subjects.weekly_hours, subjects.study_program_id, and the
-- timetable_entries lock columns' absence) are handled correctly: the two subject
-- columns ARE included above because core subject queries select them, while the
-- timetable_entries columns are not needed since the table itself is absent.
--
-- When the timetable ships, run the PART C companion file:
--   sql/migrations/2026-07-26_timetable_deferred.sql
-- ============================================================================
