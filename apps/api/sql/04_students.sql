-- Tabela: students
CREATE TABLE students (
  id                SERIAL        PRIMARY KEY,
  smer              VARCHAR(10)   NOT NULL DEFAULT 'PR',
  "indexNumber"     INTEGER       NOT NULL,
  "enrollmentYear"  INTEGER       NOT NULL,
  "lastName"        VARCHAR(100)  NOT NULL,
  "firstName"       VARCHAR(100)  NOT NULL,
  email             VARCHAR(150)  NOT NULL UNIQUE,
  "passwordHash"    TEXT          NOT NULL,
  "isActive"        BOOLEAN       NOT NULL DEFAULT TRUE,
  "twoFactorEnabled" BOOLEAN      NOT NULL DEFAULT FALSE,
  "createdAt"       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  UNIQUE (smer, "indexNumber", "enrollmentYear")
);

CREATE INDEX idx_students_email        ON students (email);
CREATE INDEX idx_students_index_number ON students ("indexNumber");
CREATE INDEX idx_students_is_active    ON students ("isActive");