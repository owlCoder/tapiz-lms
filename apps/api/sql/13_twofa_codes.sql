-- Tabela: twofa_codes
CREATE TABLE twofa_codes (
  id          SERIAL       PRIMARY KEY,
  email       VARCHAR(150) NOT NULL,
  code        VARCHAR(6)   NOT NULL,
  "expiresAt" TIMESTAMPTZ  NOT NULL,
  used        BOOLEAN      NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_twofa_email ON twofa_codes (email);