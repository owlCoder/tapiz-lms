-- Tabela: score_sheets
CREATE TABLE score_sheets (
  id             SERIAL        PRIMARY KEY,
  name           VARCHAR(200)  NOT NULL,
  "academicYear" VARCHAR(20)   NOT NULL,
  "isActive"     BOOLEAN       NOT NULL DEFAULT TRUE,
  "createdAt"    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  subject_id     INTEGER       NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id   INTEGER       NOT NULL REFERENCES assistants(id)
);

CREATE INDEX idx_score_sheets_subject   ON score_sheets (subject_id);
CREATE INDEX idx_score_sheets_assistant ON score_sheets (assistant_id);