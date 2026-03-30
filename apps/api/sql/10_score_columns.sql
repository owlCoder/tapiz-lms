-- Tabela: score_columns
CREATE TABLE score_columns (
  id          SERIAL       PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  type        VARCHAR(20)  NOT NULL DEFAULT 'number',
  formula     VARCHAR(500),
  position    INTEGER      NOT NULL DEFAULT 0,
  "maxPoints" DOUBLE PRECISION,
  "isHidden"  BOOLEAN      NOT NULL DEFAULT FALSE,
  sheet_id    INTEGER      NOT NULL REFERENCES score_sheets(id) ON DELETE CASCADE
);

CREATE INDEX idx_score_columns_sheet ON score_columns (sheet_id);