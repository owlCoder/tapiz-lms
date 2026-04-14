-- Active: 1775666342570@@127.0.0.1@5432@odp_db
-- Tabela: sheet_versions
-- Čuva snapshote (istoriju) tabela poena.
-- Snapshot je JSONB kolona koja sadrži kompletan SheetFull objekat
-- (kolone, redovi, vrednosti ćelija) u trenutku snimanja.

CREATE TABLE sheet_versions (
  id             SERIAL        PRIMARY KEY,
  sheet_id       INTEGER       NOT NULL REFERENCES score_sheets(id) ON DELETE CASCADE,
  assistant_id   INTEGER       NOT NULL REFERENCES assistants(id)   ON DELETE CASCADE,
  label          VARCHAR(200)  NOT NULL,
  snapshot       JSONB         NOT NULL,
  "createdAt"    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sheet_versions_sheet   ON sheet_versions (sheet_id, "createdAt" DESC);
CREATE INDEX idx_sheet_versions_assistant ON sheet_versions (assistant_id);
