-- Tabela: score_cells
CREATE TABLE score_cells (
  id        SERIAL       PRIMARY KEY,
  value     VARCHAR(500),
  row_id    INTEGER      NOT NULL REFERENCES score_rows(id)    ON DELETE CASCADE,
  column_id INTEGER      NOT NULL REFERENCES score_columns(id) ON DELETE CASCADE,
  UNIQUE (row_id, column_id)
);

CREATE INDEX idx_score_cells_row    ON score_cells (row_id);
CREATE INDEX idx_score_cells_column ON score_cells (column_id);