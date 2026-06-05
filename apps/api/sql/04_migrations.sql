-- Idempotent migrations for already-deployed databases.
-- 01_create.sql / 02_indexes.sql cover fresh installs; this file forward-migrates existing ones.

-- ── form sharing (subject-scoped) ────────────────────────────
-- Forms can now be tied to a subject and shared (view/edit) with that subject's assistants.
ALTER TABLE forms ADD COLUMN IF NOT EXISTS subject_id INTEGER REFERENCES subjects(id) ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS form_shares (
  id           SERIAL      PRIMARY KEY,
  form_id      INTEGER     NOT NULL REFERENCES forms(id)      ON DELETE CASCADE,
  assistant_id INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  permission   VARCHAR(8)  NOT NULL,
  shared_by    INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX        IF NOT EXISTS idx_forms_subject               ON forms (subject_id);
CREATE UNIQUE INDEX IF NOT EXISTS form_shares_form_assistant_unique ON form_shares (form_id, assistant_id);
CREATE INDEX        IF NOT EXISTS idx_form_shares_assistant       ON form_shares (assistant_id);
