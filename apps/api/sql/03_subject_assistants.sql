-- Tabela: subject_assistants
CREATE TABLE subject_assistants (
  id           SERIAL      PRIMARY KEY,
  subject_id   INTEGER     NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "assignedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, assistant_id)
);

CREATE INDEX idx_subject_assistants_subject   ON subject_assistants (subject_id);
CREATE INDEX idx_subject_assistants_assistant ON subject_assistants (assistant_id);