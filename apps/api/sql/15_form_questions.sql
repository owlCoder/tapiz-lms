-- Tabela: form_questions
CREATE TABLE form_questions (
  id         SERIAL        PRIMARY KEY,
  form_id    INTEGER       NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  label      VARCHAR(300)  NOT NULL,
  type       VARCHAR(20)   NOT NULL DEFAULT 'text',
  required   BOOLEAN       NOT NULL DEFAULT FALSE,
  options    JSONB         DEFAULT '{}',
  position   INTEGER       NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_form_questions_form ON form_questions (form_id);