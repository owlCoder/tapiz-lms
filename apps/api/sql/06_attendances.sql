-- Tabela: attendances
CREATE TABLE attendances (
  id           SERIAL      PRIMARY KEY,
  student_id   INTEGER     NOT NULL REFERENCES students(id),
  session_id   INTEGER     NOT NULL REFERENCES sessions(id),
  "recordedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, session_id)
);

CREATE INDEX idx_attendances_student_id      ON attendances (student_id);
CREATE INDEX idx_attendances_session_id      ON attendances (session_id);
CREATE INDEX idx_attendances_student_session ON attendances (student_id, session_id);