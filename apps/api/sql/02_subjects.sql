-- Tabela: subjects
CREATE TABLE subjects (
  id                 SERIAL        PRIMARY KEY,
  name               VARCHAR(200)  NOT NULL,
  code               VARCHAR(20)   NOT NULL UNIQUE,
  "absenceThreshold" INTEGER       NOT NULL DEFAULT 30,
  "isActive"         BOOLEAN       NOT NULL DEFAULT TRUE,
  "createdAt"        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  assistant_id       INTEGER       NOT NULL REFERENCES assistants(id)
);

CREATE INDEX idx_subjects_assistant_id ON subjects (assistant_id);