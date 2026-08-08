-- Rollover-safe post templates. Existing NULL rows remain legacy account-global templates.
-- STRICTLY ADDITIVE: no existing row is updated or removed. The FK cascade applies only to
-- newly created subject-scoped template rows and prevents orphaned private templates.
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '5min';

ALTER TABLE post_templates ADD COLUMN IF NOT EXISTS subject_id integer REFERENCES subjects(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_post_templates_subject ON post_templates(subject_id);

COMMIT;
