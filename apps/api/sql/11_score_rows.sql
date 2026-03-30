-- Tabela: score_rows
CREATE TABLE score_rows (
  id                    SERIAL       PRIMARY KEY,
  position              INTEGER      NOT NULL DEFAULT 0,
  "studentId"           INTEGER,
  "studentName"         VARCHAR(150),
  "indexNumber"         VARCHAR(30),
  "transferredFromYear" VARCHAR(20),
  sheet_id              INTEGER      NOT NULL REFERENCES score_sheets(id) ON DELETE CASCADE
);

CREATE INDEX idx_score_rows_sheet ON score_rows (sheet_id);