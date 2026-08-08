BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '5min';

-- Additive defaults preserve every existing notification as a GENERAL in-app notice.
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS category VARCHAR(32) NOT NULL DEFAULT 'GENERAL';
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS target_type VARCHAR(32);
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS target_id INTEGER;
CREATE INDEX IF NOT EXISTS idx_notif_target ON notifications (target_type, target_id);

-- Safe repair for a partially-applied database: only NULL legacy values are filled.
UPDATE notifications SET category = 'GENERAL' WHERE category IS NULL;
ALTER TABLE notifications ALTER COLUMN category SET DEFAULT 'GENERAL';
ALTER TABLE notifications ALTER COLUMN category SET NOT NULL;

DO $$ BEGIN
  ALTER TABLE notifications ADD CONSTRAINT notifications_category_check
    CHECK (category IN ('GENERAL', 'GRADES', 'ASSIGNMENTS', 'OFFICE_HOURS', 'EXAMS'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE notifications ADD CONSTRAINT notifications_target_type_check
    CHECK (target_type IS NULL OR target_type IN ('grade', 'assignment', 'office_hour', 'exam'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE notifications ADD CONSTRAINT notifications_target_pair_check
    CHECK ((target_type IS NULL) = (target_id IS NULL));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- A polymorphic recipient deliberately has no FK: students and assistants have overlapping ids.
-- The role is part of the unique key, so a preference can never cross account types by accident.
CREATE TABLE IF NOT EXISTS notification_preferences (
  id SERIAL PRIMARY KEY,
  recipient_id INTEGER NOT NULL,
  recipient_role VARCHAR(16) NOT NULL,
  category VARCHAR(32) NOT NULL,
  channel VARCHAR(16) NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT notification_preferences_role_check CHECK (recipient_role IN ('student', 'assistant')),
  CONSTRAINT notification_preferences_category_check CHECK (category IN ('GENERAL', 'GRADES', 'ASSIGNMENTS', 'OFFICE_HOURS', 'EXAMS')),
  CONSTRAINT notification_preferences_channel_check CHECK (channel IN ('IN_APP', 'EMAIL')),
  CONSTRAINT uq_notification_preferences_recipient_category_channel
    UNIQUE (recipient_id, recipient_role, category, channel)
);
CREATE INDEX IF NOT EXISTS idx_notification_preferences_student_in_app
  ON notification_preferences (recipient_id, recipient_role, channel, enabled);

COMMIT;
