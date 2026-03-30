-- Tabela: sessions
CREATE TABLE sessions (
  id              SERIAL        PRIMARY KEY,
  "sessionNumber" INTEGER       NOT NULL,
  "qrToken"       VARCHAR(255)  NOT NULL,
  "qrExpiresAt"   TIMESTAMPTZ   NOT NULL,
  "isActive"      BOOLEAN       NOT NULL DEFAULT TRUE,
  "createdAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  subject_id      INTEGER       NOT NULL REFERENCES subjects(id)
);

CREATE INDEX idx_sessions_subject_id ON sessions (subject_id);
CREATE INDEX idx_sessions_is_active  ON sessions ("isActive");
CREATE INDEX idx_sessions_qr_token   ON sessions ("qrToken");