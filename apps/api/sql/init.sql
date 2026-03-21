-- ============================================================
-- Aiven PostgreSQL instanci
-- ============================================================

-- Redosljed kreiranja je bitan zbog foreign key zavisnosti:
-- assistants → subjects → students → student_subjects
--                       → sessions → attendances

-- ------------------------------------------------------------
-- DROP (obrnuti redosled zbog FK zavisnosti)
-- ------------------------------------------------------------
DROP TABLE IF EXISTS student_subjects CASCADE;
DROP TABLE IF EXISTS attendances      CASCADE;
DROP TABLE IF EXISTS sessions         CASCADE;
DROP TABLE IF EXISTS student_subjects CASCADE;
DROP TABLE IF EXISTS subjects         CASCADE;
DROP TABLE IF EXISTS students         CASCADE;
DROP TABLE IF EXISTS assistants       CASCADE;

-- ------------------------------------------------------------
-- 1. assistants
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assistants (
  id            SERIAL        PRIMARY KEY,
  email         VARCHAR(150)  NOT NULL UNIQUE,
  "passwordHash" TEXT         NOT NULL,
  "firstName"   VARCHAR(100)  NOT NULL,
  "lastName"    VARCHAR(100)  NOT NULL DEFAULT '',
  "isActive"    BOOLEAN       NOT NULL DEFAULT TRUE,
  "createdAt"   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assistants_email ON assistants (email);

-- ------------------------------------------------------------
-- 2. subjects
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subjects (
  id                  SERIAL        PRIMARY KEY,
  name                VARCHAR(200)  NOT NULL,
  code                VARCHAR(20)   NOT NULL,
  "absenceThreshold"  INTEGER       NOT NULL DEFAULT 30,
  "isActive"          BOOLEAN       NOT NULL DEFAULT TRUE,
  "createdAt"         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  assistant_id        INTEGER       NOT NULL REFERENCES assistants(id)
);

CREATE INDEX IF NOT EXISTS idx_subjects_assistant_id ON subjects (assistant_id);

-- ------------------------------------------------------------
-- 3. students
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
  id               SERIAL        PRIMARY KEY,
  smer             VARCHAR(10)   NOT NULL DEFAULT 'PR',
  "indexNumber"    INTEGER       NOT NULL UNIQUE,
  "enrollmentYear" INTEGER       NOT NULL,
  "lastName"       VARCHAR(100)  NOT NULL,
  "firstName"      VARCHAR(100)  NOT NULL,
  email            VARCHAR(150)  NOT NULL UNIQUE,
  "passwordHash"   TEXT          NOT NULL,
  "isActive"       BOOLEAN       NOT NULL DEFAULT TRUE,
  "createdAt"      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_students_email        ON students (email);
CREATE INDEX IF NOT EXISTS idx_students_index_number ON students ("indexNumber");
CREATE INDEX IF NOT EXISTS idx_students_is_active    ON students ("isActive");

-- ------------------------------------------------------------
-- 4. sessions
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sessions (
  id              SERIAL        PRIMARY KEY,
  "sessionNumber" INTEGER       NOT NULL,
  "qrToken"       VARCHAR(255)  NOT NULL,
  "qrExpiresAt"   TIMESTAMPTZ   NOT NULL,
  "isActive"      BOOLEAN       NOT NULL DEFAULT TRUE,
  "createdAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  subject_id      INTEGER       NOT NULL REFERENCES subjects(id)
);

CREATE INDEX IF NOT EXISTS idx_sessions_subject_id ON sessions (subject_id);
CREATE INDEX IF NOT EXISTS idx_sessions_is_active  ON sessions ("isActive");
CREATE INDEX IF NOT EXISTS idx_sessions_qr_token   ON sessions ("qrToken");

-- ------------------------------------------------------------
-- 5. attendances
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attendances (
  id          SERIAL       PRIMARY KEY,
  student_id  INTEGER      NOT NULL REFERENCES students(id),
  session_id  INTEGER      NOT NULL REFERENCES sessions(id),
  "recordedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, session_id)
);

CREATE INDEX IF NOT EXISTS idx_attendances_student_id      ON attendances (student_id);
CREATE INDEX IF NOT EXISTS idx_attendances_session_id      ON attendances (session_id);
CREATE INDEX IF NOT EXISTS idx_attendances_student_session ON attendances (student_id, session_id);

-- ------------------------------------------------------------
-- 6. student_subjects
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS student_subjects (
  id          SERIAL       PRIMARY KEY,
  student_id  INTEGER      NOT NULL REFERENCES students(id),
  subject_id  INTEGER      NOT NULL REFERENCES subjects(id),
  "enrolledAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject_id)
);

CREATE INDEX IF NOT EXISTS idx_student_subjects_student_id ON student_subjects (student_id);
CREATE INDEX IF NOT EXISTS idx_student_subjects_subject_id ON student_subjects (subject_id);

-- ------------------------------------------------------------
-- Provera
-- ------------------------------------------------------------
SELECT
  tablename,
  (SELECT COUNT(*) FROM information_schema.columns
   WHERE table_name = t.tablename AND table_schema = 'public') AS broj_kolona
FROM pg_tables t
WHERE schemaname = 'public'
ORDER BY tablename;