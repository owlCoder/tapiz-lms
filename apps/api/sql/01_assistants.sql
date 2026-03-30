-- Tabela: assistants
CREATE TABLE assistants (
  id                SERIAL        PRIMARY KEY,
  email             VARCHAR(150)  NOT NULL UNIQUE,
  "passwordHash"    TEXT          NOT NULL,
  "firstName"       VARCHAR(100)  NOT NULL,
  "lastName"        VARCHAR(100)  NOT NULL DEFAULT '',
  "isActive"        BOOLEAN       NOT NULL DEFAULT TRUE,
  "twoFactorEnabled" BOOLEAN      NOT NULL DEFAULT FALSE,
  "lastLoginAt"     TIMESTAMPTZ   DEFAULT NULL,
  "createdAt"       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_assistants_email ON assistants (email);