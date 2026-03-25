-- ============================================================
-- Evidentiraj — kompletna inicijalizacija baze
-- ============================================================
--
-- Redosled kreiranja (FK zavisnosti):
--   assistants
--     → subjects            (assistant_id)
--       → subject_assistants (subject_id, assistant_id)
--       → sessions           (subject_id)
--         → attendances      (session_id)
--       → student_subjects   (subject_id)
--       → score_sheets       (subject_id, assistant_id)
--         → score_columns    (sheet_id)
--         → score_rows       (sheet_id)
--           → score_cells    (row_id, column_id)
--     → students
--       → student_subjects   (student_id)
--       → attendances        (student_id)
--       → notifications      (student_id)
--     → forms                (assistant_id)
--       → form_questions     (form_id)
--       → form_responses     (form_id)
--
-- Pokretanje: psql -U <user> -d <dbname> -f init.sql
-- ============================================================

-- ------------------------------------------------------------
-- DROP — obrnuti redosled zbog FK zavisnosti
-- ------------------------------------------------------------
DROP TABLE IF EXISTS form_responses   CASCADE;
DROP TABLE IF EXISTS form_questions   CASCADE;
DROP TABLE IF EXISTS forms            CASCADE;
DROP TABLE IF EXISTS twofa_codes      CASCADE;
DROP TABLE IF EXISTS score_cells      CASCADE;
DROP TABLE IF EXISTS score_rows       CASCADE;
DROP TABLE IF EXISTS score_columns    CASCADE;
DROP TABLE IF EXISTS score_sheets     CASCADE;
DROP TABLE IF EXISTS notifications    CASCADE;
DROP TABLE IF EXISTS subject_assistants CASCADE;
DROP TABLE IF EXISTS student_subjects CASCADE;
DROP TABLE IF EXISTS attendances      CASCADE;
DROP TABLE IF EXISTS sessions         CASCADE;
DROP TABLE IF EXISTS subjects         CASCADE;
DROP TABLE IF EXISTS students         CASCADE;
DROP TABLE IF EXISTS assistants       CASCADE;

-- ------------------------------------------------------------
-- 1. assistants
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 2. subjects
-- ------------------------------------------------------------
CREATE TABLE subjects (
  id                 SERIAL        PRIMARY KEY,
  name               VARCHAR(200)  NOT NULL,
  code               VARCHAR(20)   NOT NULL UNIQUE,
  "absenceThreshold" INTEGER       NOT NULL DEFAULT 30,
  "isActive"         BOOLEAN       NOT NULL DEFAULT TRUE,
  "createdAt"        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  assistant_id       INTEGER       NOT NULL REFERENCES assistants(id)
);

CREATE INDEX idx_subjects_assistant_id ON subjects (assistant_id);

-- ------------------------------------------------------------
-- 3. subject_assistants — više asistenata po predmetu
-- ------------------------------------------------------------
CREATE TABLE subject_assistants (
  id           SERIAL      PRIMARY KEY,
  subject_id   INTEGER     NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "assignedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, assistant_id)
);

CREATE INDEX idx_subject_assistants_subject   ON subject_assistants (subject_id);
CREATE INDEX idx_subject_assistants_assistant ON subject_assistants (assistant_id);

-- ------------------------------------------------------------
-- 4. students
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 5. sessions
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 6. attendances
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 7. student_subjects
-- ------------------------------------------------------------
CREATE TABLE student_subjects (
  id           SERIAL      PRIMARY KEY,
  student_id   INTEGER     NOT NULL REFERENCES students(id),
  subject_id   INTEGER     NOT NULL REFERENCES subjects(id),
  "enrolledAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject_id)
);

CREATE INDEX idx_student_subjects_student_id ON student_subjects (student_id);
CREATE INDEX idx_student_subjects_subject_id ON student_subjects (subject_id);

-- ------------------------------------------------------------
-- 8. notifications
-- ------------------------------------------------------------
CREATE TABLE notifications (
  id          SERIAL      PRIMARY KEY,
  student_id  INTEGER     NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id  INTEGER              REFERENCES subjects(id) ON DELETE CASCADE,
  type        VARCHAR(50) NOT NULL DEFAULT 'ABSENCE_WARNING',
  message     TEXT        NOT NULL,
  "isRead"    BOOLEAN     NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_student_id ON notifications (student_id);
CREATE INDEX idx_notifications_unread     ON notifications (student_id, "isRead");

-- ------------------------------------------------------------
-- 9. score_sheets
-- ------------------------------------------------------------
CREATE TABLE score_sheets (
  id             SERIAL        PRIMARY KEY,
  name           VARCHAR(200)  NOT NULL,
  "academicYear" VARCHAR(20)   NOT NULL,
  "isActive"     BOOLEAN       NOT NULL DEFAULT TRUE,
  "createdAt"    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  subject_id     INTEGER       NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id   INTEGER       NOT NULL REFERENCES assistants(id)
);

CREATE INDEX idx_score_sheets_subject   ON score_sheets (subject_id);
CREATE INDEX idx_score_sheets_assistant ON score_sheets (assistant_id);

-- ------------------------------------------------------------
-- 10. score_columns
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 11. score_rows
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 12. score_cells
-- ------------------------------------------------------------
CREATE TABLE score_cells (
  id        SERIAL       PRIMARY KEY,
  value     VARCHAR(500),
  row_id    INTEGER      NOT NULL REFERENCES score_rows(id)    ON DELETE CASCADE,
  column_id INTEGER      NOT NULL REFERENCES score_columns(id) ON DELETE CASCADE,
  UNIQUE (row_id, column_id)
);

CREATE INDEX idx_score_cells_row    ON score_cells (row_id);
CREATE INDEX idx_score_cells_column ON score_cells (column_id);

-- ------------------------------------------------------------
-- 13. twofa_codes (2FA kodovi)
-- ------------------------------------------------------------
CREATE TABLE twofa_codes (
  id          SERIAL       PRIMARY KEY,
  email       VARCHAR(150) NOT NULL,
  code        VARCHAR(6)   NOT NULL,
  "expiresAt" TIMESTAMPTZ  NOT NULL,
  used        BOOLEAN      NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_twofa_email ON twofa_codes (email);

-- ------------------------------------------------------------
-- 14. forms (Forme za prikupljanje podataka)
-- ------------------------------------------------------------
CREATE TABLE forms (
  id           SERIAL        PRIMARY KEY,
  title        VARCHAR(200)  NOT NULL,
  description  TEXT,
  "publicToken" VARCHAR(64)  NOT NULL UNIQUE,
  "isActive"   BOOLEAN       NOT NULL DEFAULT TRUE,
  assistant_id INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "createdAt"  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_forms_assistant ON forms (assistant_id);
CREATE INDEX idx_forms_token     ON forms ("publicToken");

-- ------------------------------------------------------------
-- 15. form_questions (Pitanja u formama)
-- ------------------------------------------------------------
CREATE TABLE form_questions (
  id         SERIAL        PRIMARY KEY,
  form_id    INTEGER       NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  label      VARCHAR(300)  NOT NULL,
  type       VARCHAR(20)   NOT NULL DEFAULT 'text',  -- text | number | select | checkbox | radio | textarea
  required   BOOLEAN       NOT NULL DEFAULT FALSE,
  options    TEXT,          -- JSON array for select/radio/checkbox options
  position   INTEGER       NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_form_questions_form ON form_questions (form_id);

-- ------------------------------------------------------------
-- 16. form_responses (Odgovori na forme)
-- ------------------------------------------------------------
CREATE TABLE form_responses (
  id          SERIAL       PRIMARY KEY,
  form_id     INTEGER      NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  answers     JSONB        NOT NULL DEFAULT '{}',
  "submittedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip          VARCHAR(45)
);

CREATE INDEX idx_form_responses_form ON form_responses (form_id);

-- ============================================================
-- KRITIČNI INDEKSI ZA ATTENDANCE STATISTIKU
-- ============================================================

-- 1. Za getStatsBySubject() - glavni endpoint
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_attendances_session_stats 
ON attendances (session_id, student_id, "recordedAt");

-- 2. Za COUNT queries u getStatsBySubject()
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_attendances_count_by_session 
ON attendances (session_id);

-- 3. Za getMatrixBySubject() - matrica prisustva
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_attendances_student_session 
ON attendances (student_id, session_id);

-- 4. Sessions indeksi
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sessions_subject_id 
ON sessions (subject_id);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sessions_active_expires 
ON sessions (subject_id, "isActive", "qrExpiresAt") 
WHERE "isActive" = true;

-- 5. StudentSubjects indeksi
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_student_subjects_subject_student 
ON student_subjects (subject_id, student_id);

-- 6. Subjects indeksi
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_subjects_assistant_active 
ON subjects (assistant_id, "isActive") 
WHERE "isActive" = true;

-- 7. Notifications indeksi
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_notifications_student_read 
ON notifications (student_id, "isRead", "createdAt" DESC);

-- 8. SubjectAssistants indeksi
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_subject_assistants_lookup 
ON subject_assistants (subject_id, assistant_id);

-- 9. Dodatni indeks za sessions po subject_id i sessionNumber
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sessions_subject_number 
ON sessions (subject_id, "sessionNumber");

-- 10. Indeks za attendances po vremenu (za vremenske upite)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_attendances_recorded_at 
ON attendances ("recordedAt" DESC);

-- 11. Indeks za student_subjects sa enrolledAt
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_student_subjects_enrolled 
ON student_subjects (subject_id, "enrolledAt" DESC);

-- ------------------------------------------------------------
-- Provera — lista tabela sa brojem kolona
-- ------------------------------------------------------------
SELECT
  tablename,
  (SELECT COUNT(*)
   FROM information_schema.columns
   WHERE table_name = t.tablename AND table_schema = 'public') AS broj_kolona
FROM pg_tables t
WHERE schemaname = 'public'
ORDER BY tablename;