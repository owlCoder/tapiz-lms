-- Tabela: forms
CREATE TABLE forms (
  id           SERIAL        PRIMARY KEY,
  title        VARCHAR(200)  NOT NULL,
  description  TEXT,
  "publicToken" VARCHAR(64)  NOT NULL UNIQUE,
  "isActive"   BOOLEAN       NOT NULL DEFAULT TRUE,
  "assistant_id" INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "createdAt"  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_forms_assistant ON forms (assistant_id);
CREATE INDEX idx_forms_token     ON forms ("publicToken");