-- Tabela: form_responses
CREATE TABLE form_responses (
  id          SERIAL       PRIMARY KEY,
  form_id     INTEGER      NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  answers     JSONB        NOT NULL DEFAULT '{}',
  "submittedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip          VARCHAR(45)
);

CREATE INDEX idx_form_responses_form ON form_responses (form_id);