-- ══════════════════════════════════════════════════════════════
-- 04_migrations.sql  —  Incremental migrations (idempotent)
-- Safe to re-run: uses IF NOT EXISTS / IF EXISTS guards throughout.
-- Run AFTER 01_create.sql and 02_indexes.sql.
-- ══════════════════════════════════════════════════════════════

-- ── 1. Scheduled release columns on posts ────────────────────
ALTER TABLE posts
  ADD COLUMN IF NOT EXISTS publish_at          TIMESTAMPTZ  NULL,
  ADD COLUMN IF NOT EXISTS expires_at          TIMESTAMPTZ  NULL,
  ADD COLUMN IF NOT EXISTS lock_after          TIMESTAMPTZ  NULL,
  ADD COLUMN IF NOT EXISTS notify_on_publish   BOOLEAN      NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS publish_to_all_groups BOOLEAN    NOT NULL DEFAULT FALSE;

-- ── 2. Scheduled release + publish state columns on materials ─
ALTER TABLE materials
  ADD COLUMN IF NOT EXISTS is_published      BOOLEAN     NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_locked         BOOLEAN     NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS publish_at        TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS expires_at        TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS lock_after        TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS notify_on_publish BOOLEAN     NOT NULL DEFAULT FALSE;

-- ── 3. Indexes for scheduled-release queries ──────────────────
CREATE INDEX IF NOT EXISTS idx_posts_publish_at      ON posts(publish_at)      WHERE publish_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_materials_publish_at  ON materials(publish_at)  WHERE publish_at IS NOT NULL;

-- ── 4. Draft autosave table ───────────────────────────────────
CREATE TABLE IF NOT EXISTS content_drafts (
  id           SERIAL        PRIMARY KEY,
  entity_type  VARCHAR(30)   NOT NULL,
  entity_id    INTEGER       NULL,
  assistant_id INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  subject_id   INTEGER       NULL     REFERENCES subjects(id)   ON DELETE CASCADE,
  content      JSONB         NOT NULL DEFAULT '{}',
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  expires_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW() + INTERVAL '7 days'
);
-- Unique per (entity_type, entity_id, assistant_id) — NULLs handled by partial index
CREATE UNIQUE INDEX IF NOT EXISTS uq_content_drafts_entity_non_null
  ON content_drafts(entity_type, entity_id, assistant_id)
  WHERE entity_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_content_drafts_entity_null
  ON content_drafts(entity_type, assistant_id)
  WHERE entity_id IS NULL;

-- ── 5. Office hours tables ────────────────────────────────────
CREATE TABLE IF NOT EXISTS office_hours_slots (
  id           SERIAL       PRIMARY KEY,
  assistant_id INTEGER      NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  subject_id   INTEGER      NULL     REFERENCES subjects(id)   ON DELETE SET NULL,
  starts_at    TIMESTAMPTZ  NOT NULL,
  ends_at      TIMESTAMPTZ  NOT NULL,
  location     VARCHAR(200) NOT NULL DEFAULT '',
  max_bookings SMALLINT     NOT NULL DEFAULT 1,
  is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
  notes        TEXT         NOT NULL DEFAULT '',
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS office_hours_bookings (
  id           SERIAL       PRIMARY KEY,
  slot_id      INTEGER      NOT NULL REFERENCES office_hours_slots(id) ON DELETE CASCADE,
  student_id   INTEGER      NOT NULL REFERENCES students(id)           ON DELETE CASCADE,
  status       VARCHAR(20)  NOT NULL DEFAULT 'confirmed',
  note         TEXT         NOT NULL DEFAULT '',
  booked_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ  NULL,
  UNIQUE(slot_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_oh_slots_assistant  ON office_hours_slots(assistant_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_oh_slots_subject    ON office_hours_slots(subject_id)  WHERE subject_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_oh_bookings_student ON office_hours_bookings(student_id);

-- ── 6. Activity log enums + table ────────────────────────────
DO $$ BEGIN
  CREATE TYPE activity_log_entity AS ENUM (
    'post', 'material', 'quiz', 'form', 'session', 'scoresheet', 'practical'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE activity_log_action AS ENUM (
    'created', 'updated', 'deleted', 'published', 'unpublished',
    'locked', 'graded', 'submitted'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS activity_logs (
  id           SERIAL                  PRIMARY KEY,
  assistant_id INTEGER                 NULL REFERENCES assistants(id) ON DELETE SET NULL,
  faculty_id   INTEGER                 NULL,
  subject_id   INTEGER                 NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  entity       activity_log_entity     NOT NULL,
  action       activity_log_action     NOT NULL,
  entity_id    INTEGER                 NULL,
  entity_title VARCHAR(300)            NOT NULL DEFAULT '',
  created_at   TIMESTAMPTZ             NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_assistant ON activity_logs(assistant_id, created_at DESC) WHERE assistant_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_activity_logs_faculty   ON activity_logs(faculty_id,   created_at DESC) WHERE faculty_id   IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_activity_logs_subject   ON activity_logs(subject_id,   created_at DESC) WHERE subject_id   IS NOT NULL;

-- ── 7. Fix activity_logs: subject FK cascade→set null, drop unused indexes ──
-- subject_id ON DELETE CASCADE permanently deleted activity history on subject removal.
-- faculty_id and subject_id indexes are unused (faculty_id never populated at write time;
-- getBySubject endpoint removed).
DO $$ BEGIN
  ALTER TABLE activity_logs
    DROP CONSTRAINT IF EXISTS activity_logs_subject_id_fkey;
  ALTER TABLE activity_logs
    ADD CONSTRAINT activity_logs_subject_id_fkey
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL;
EXCEPTION WHEN others THEN NULL; END $$;

DROP INDEX IF EXISTS idx_activity_logs_faculty;
DROP INDEX IF EXISTS idx_activity_logs_subject;
DROP INDEX IF EXISTS idx_al_faculty_created;
DROP INDEX IF EXISTS idx_al_subject_created;

-- ══════════════════════════════════════════════════════════════
-- pg_cron additions (run only if pg_cron extension is enabled)
-- Aiven: Services → Extensions → pg_cron must be ON first.
-- cron.schedule() is idempotent by job name — safe to re-run.
-- ══════════════════════════════════════════════════════════════

-- 7. Delete expired content drafts daily at 03:00 UTC
SELECT cron.schedule(
  'cleanup-expired-drafts',
  '0 3 * * *',
  $$DELETE FROM content_drafts WHERE expires_at < NOW()$$
);

-- 8. Prune activity logs older than 7 days at 03:05 UTC
SELECT cron.schedule(
  'cleanup-activity-logs',
  '5 3 * * *',
  $$DELETE FROM activity_logs WHERE created_at < NOW() - INTERVAL '7 days'$$
);
