-- ============================================================
-- 01_create.sql  —  Schema creation (tables + constraints only)
-- Run this first, then run 02_indexes.sql
-- ============================================================

-- ── assistants ───────────────────────────────────────────────
CREATE TABLE assistants (
  id                    SERIAL        PRIMARY KEY,
  email                 VARCHAR(150)  NOT NULL UNIQUE,
  "passwordHash"        TEXT          NOT NULL,
  "firstName"           VARCHAR(100)  NOT NULL,
  "lastName"            VARCHAR(100)  NOT NULL DEFAULT '',
  "isActive"            BOOLEAN       NOT NULL DEFAULT TRUE,
  "twoFactorEnabled"    BOOLEAN       NOT NULL DEFAULT FALSE,
  "twoFactorMethod"     VARCHAR(10)   NOT NULL DEFAULT 'email',
  "totpSecret"          TEXT,
  "totpRecoveryCodes"   TEXT,
  "lastLoginAt"         TIMESTAMPTZ            DEFAULT NULL,
  "createdAt"           TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── subjects ─────────────────────────────────────────────────
CREATE TABLE subjects (
  id                    SERIAL        PRIMARY KEY,
  name                  VARCHAR(200)  NOT NULL,
  code                  VARCHAR(20)   NOT NULL,
  "academicYear"        VARCHAR(9)    NOT NULL DEFAULT '',
  "absenceThreshold"    INTEGER       NOT NULL DEFAULT 30,
  "isActive"            BOOLEAN       NOT NULL DEFAULT TRUE,
  "allowSelfEnrollment" BOOLEAN       NOT NULL DEFAULT FALSE,
  sort_order            INTEGER       NOT NULL DEFAULT 0,
  smer                  VARCHAR(10)   NOT NULL DEFAULT 'PR',
  "createdAt"           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  assistant_id          INTEGER       NOT NULL REFERENCES assistants(id),
  UNIQUE (name, code, "academicYear")
);

-- ── subject_assistants ───────────────────────────────────────
CREATE TABLE subject_assistants (
  id            SERIAL       PRIMARY KEY,
  subject_id    INTEGER      NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id  INTEGER      NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "assignedAt"  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, assistant_id)
);

-- ── students ─────────────────────────────────────────────────
CREATE TABLE students (
  id                    SERIAL        PRIMARY KEY,
  smer                  VARCHAR(10)   NOT NULL DEFAULT 'PR',
  "indexNumber"         INTEGER       NOT NULL,
  "enrollmentYear"      INTEGER       NOT NULL,
  "lastName"            VARCHAR(100)  NOT NULL,
  "firstName"           VARCHAR(100)  NOT NULL,
  email                 VARCHAR(150)  NOT NULL UNIQUE,
  "passwordHash"        TEXT          NOT NULL,
  "isActive"            BOOLEAN       NOT NULL DEFAULT TRUE,
  "twoFactorEnabled"    BOOLEAN       NOT NULL DEFAULT FALSE,
  "twoFactorMethod"     VARCHAR(10)   NOT NULL DEFAULT 'email',
  "totpSecret"          TEXT,
  "totpRecoveryCodes"   TEXT,
  grupa                 SMALLINT,
  "createdAt"           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  UNIQUE (smer, "indexNumber", "enrollmentYear")
);

-- ── sessions ─────────────────────────────────────────────────
CREATE TABLE sessions (
  id               SERIAL        PRIMARY KEY,
  "sessionNumber"  INTEGER       NOT NULL,
  "qrToken"        VARCHAR(255)  NOT NULL,
  "qrExpiresAt"    TIMESTAMPTZ   NOT NULL,
  "isActive"       BOOLEAN       NOT NULL DEFAULT TRUE,
  "sessionType"    VARCHAR(50)   NOT NULL DEFAULT 'Računarske vežbe',
  "createdAt"      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  subject_id       INTEGER       NOT NULL REFERENCES subjects(id)
);

-- ── attendances ──────────────────────────────────────────────
CREATE TABLE attendances (
  id            SERIAL       PRIMARY KEY,
  student_id    INTEGER      NOT NULL REFERENCES students(id),
  session_id    INTEGER      NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  "recordedAt"  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, session_id)
);

-- ── student_subjects ─────────────────────────────────────────
CREATE TABLE student_subjects (
  id           SERIAL       PRIMARY KEY,
  student_id   INTEGER      NOT NULL REFERENCES students(id),
  subject_id   INTEGER      NOT NULL REFERENCES subjects(id),
  "enrolledAt" TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject_id)
);

-- ── notifications ────────────────────────────────────────────
CREATE TABLE notifications (
  id          SERIAL       PRIMARY KEY,
  student_id  INTEGER      NOT NULL REFERENCES students(id)  ON DELETE CASCADE,
  subject_id  INTEGER               REFERENCES subjects(id)  ON DELETE CASCADE,
  type        VARCHAR(50)  NOT NULL DEFAULT 'ABSENCE_WARNING',
  message     TEXT         NOT NULL,
  "isRead"    BOOLEAN      NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ── score_sheets ─────────────────────────────────────────────
CREATE TABLE score_sheets (
  id              SERIAL        PRIMARY KEY,
  name            VARCHAR(200)  NOT NULL,
  "academicYear"  VARCHAR(20)   NOT NULL,
  "isActive"      BOOLEAN       NOT NULL DEFAULT TRUE,
  "createdAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  subject_id      INTEGER       NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id    INTEGER       NOT NULL REFERENCES assistants(id)
);

-- ── score_columns ────────────────────────────────────────────
CREATE TABLE score_columns (
  id          SERIAL        PRIMARY KEY,
  name        VARCHAR(100)  NOT NULL,
  type        VARCHAR(20)   NOT NULL DEFAULT 'number',
  formula     VARCHAR(500),
  position    INTEGER       NOT NULL DEFAULT 0,
  "maxPoints" DOUBLE PRECISION,
  "isHidden"  BOOLEAN       NOT NULL DEFAULT FALSE,
  sheet_id    INTEGER       NOT NULL REFERENCES score_sheets(id) ON DELETE CASCADE
);

-- ── score_rows ───────────────────────────────────────────────
CREATE TABLE score_rows (
  id                    SERIAL       PRIMARY KEY,
  position              INTEGER      NOT NULL DEFAULT 0,
  "studentId"           INTEGER,
  "studentName"         VARCHAR(150),
  "indexNumber"         VARCHAR(30),
  "transferredFromYear" VARCHAR(20),
  sheet_id              INTEGER      NOT NULL REFERENCES score_sheets(id) ON DELETE CASCADE
);

-- ── score_cells ──────────────────────────────────────────────
CREATE TABLE score_cells (
  id         SERIAL       PRIMARY KEY,
  value      VARCHAR(500),
  row_id     INTEGER      NOT NULL REFERENCES score_rows(id)    ON DELETE CASCADE,
  column_id  INTEGER      NOT NULL REFERENCES score_columns(id) ON DELETE CASCADE,
  UNIQUE (row_id, column_id)
);

-- ── sheet_versions ───────────────────────────────────────────
CREATE TABLE sheet_versions (
  id                SERIAL        PRIMARY KEY,
  sheet_id          INTEGER       NOT NULL REFERENCES score_sheets(id) ON DELETE CASCADE,
  assistant_id      INTEGER       NOT NULL REFERENCES assistants(id)   ON DELETE CASCADE,
  label             VARCHAR(200)  NOT NULL,
  snapshot          JSONB         NOT NULL,
  "parentVersionId" INTEGER,
  "isFullSnapshot"  BOOLEAN       NOT NULL DEFAULT TRUE,
  "createdAt"       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── forms ────────────────────────────────────────────────────
CREATE TABLE forms (
  id            SERIAL        PRIMARY KEY,
  title         VARCHAR(200)  NOT NULL,
  description   TEXT,
  "publicToken" VARCHAR(64)   NOT NULL UNIQUE,
  "isActive"    BOOLEAN       NOT NULL DEFAULT TRUE,
  "openAt"      TIMESTAMPTZ,
  "closeAt"     TIMESTAMPTZ,
  assistant_id  INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "createdAt"   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── form_questions ───────────────────────────────────────────
CREATE TABLE form_questions (
  id          SERIAL        PRIMARY KEY,
  form_id     INTEGER       NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  label       VARCHAR(300)  NOT NULL,
  type        VARCHAR(20)   NOT NULL DEFAULT 'text',
  required    BOOLEAN       NOT NULL DEFAULT FALSE,
  options     JSONB                  DEFAULT '{}',
  position    INTEGER       NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── form_responses ───────────────────────────────────────────
CREATE TABLE form_responses (
  id            SERIAL       PRIMARY KEY,
  form_id       INTEGER      NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  answers       JSONB        NOT NULL DEFAULT '{}',
  "submittedAt" TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  ip            VARCHAR(45)
);

-- ── posts ────────────────────────────────────────────────────
CREATE TABLE posts (
  id             SERIAL        PRIMARY KEY,
  title          VARCHAR(300)  NOT NULL,
  content        TEXT          NOT NULL,
  "isPublished"  BOOLEAN       NOT NULL DEFAULT FALSE,
  subject_id     INTEGER       NOT NULL REFERENCES subjects(id)    ON DELETE CASCADE,
  assistant_id   INTEGER       NOT NULL REFERENCES assistants(id)  ON DELETE CASCADE,
  "createdAt"    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE post_attachments (
  id           SERIAL        PRIMARY KEY,
  post_id      INTEGER       NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  "fileId"     VARCHAR(512)  NOT NULL,
  "fileName"   VARCHAR(300)  NOT NULL,
  "mimeType"   VARCHAR(127)  NOT NULL DEFAULT 'application/octet-stream',
  size         INTEGER       NOT NULL DEFAULT 0,
  "uploadedAt" TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── materials ────────────────────────────────────────────────
CREATE TABLE materials (
  id           SERIAL        PRIMARY KEY,
  title        VARCHAR(300)  NOT NULL,
  description  TEXT          NOT NULL DEFAULT '',
  folder       VARCHAR(200)  NOT NULL DEFAULT '',
  "sortOrder"  INTEGER       NOT NULL DEFAULT 0,
  subject_id   INTEGER       NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "createdAt"  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE material_attachments (
  id           SERIAL        PRIMARY KEY,
  material_id  INTEGER       NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  "fileId"     VARCHAR(512)  NOT NULL,
  "fileName"   VARCHAR(300)  NOT NULL,
  "mimeType"   VARCHAR(127)  NOT NULL DEFAULT 'application/octet-stream',
  size         INTEGER       NOT NULL DEFAULT 0,
  "uploadedAt" TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── question_banks ───────────────────────────────────────────
CREATE TABLE question_banks (
  id           SERIAL        PRIMARY KEY,
  name         VARCHAR(200)  NOT NULL,
  subject_id   INTEGER       NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "createdAt"  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── questions ────────────────────────────────────────────────
CREATE TABLE questions (
  id          SERIAL           PRIMARY KEY,
  bank_id     INTEGER          NOT NULL REFERENCES question_banks(id) ON DELETE CASCADE,
  text        TEXT             NOT NULL,
  type        VARCHAR(20)      NOT NULL DEFAULT 'single',  -- single | multiple | truefalse
  points      DOUBLE PRECISION NOT NULL DEFAULT 1,
  explanation TEXT,
  position    INTEGER          NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

-- ── question_options ─────────────────────────────────────────
CREATE TABLE question_options (
  id          SERIAL        PRIMARY KEY,
  question_id INTEGER       NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  text        VARCHAR(500)  NOT NULL,
  is_correct  BOOLEAN       NOT NULL DEFAULT FALSE,
  position    INTEGER       NOT NULL DEFAULT 0
);

-- ── quizzes ──────────────────────────────────────────────────
CREATE TABLE quizzes (
  id                  SERIAL           PRIMARY KEY,
  title               VARCHAR(300)     NOT NULL,
  subject_id          INTEGER          NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id        INTEGER          NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "opensAt"           TIMESTAMPTZ,
  "closesAt"          TIMESTAMPTZ,
  "durationMinutes"   INTEGER,
  "maxAttempts"       SMALLINT         NOT NULL DEFAULT 1,
  "shuffleQuestions"  BOOLEAN          NOT NULL DEFAULT FALSE,
  "shuffleOptions"    BOOLEAN          NOT NULL DEFAULT FALSE,
  "showResultsAfter"  VARCHAR(20)      NOT NULL DEFAULT 'submission',  -- submission | closing
  "scoreColumnId"     INTEGER,
  "penaltyPercent"    DOUBLE PRECISION,
  "createdAt"         TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  "updatedAt"         TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

-- ── quiz_questions ───────────────────────────────────────────
CREATE TABLE quiz_questions (
  id          SERIAL  PRIMARY KEY,
  quiz_id     INTEGER NOT NULL REFERENCES quizzes(id)   ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE RESTRICT,
  position    INTEGER NOT NULL DEFAULT 0,
  UNIQUE (quiz_id, question_id)
);

-- ── quiz_attempts ────────────────────────────────────────────
CREATE TABLE quiz_attempts (
  id              SERIAL           PRIMARY KEY,
  quiz_id         INTEGER          NOT NULL REFERENCES quizzes(id)  ON DELETE CASCADE,
  student_id      INTEGER          NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  "questionOrder" JSONB            NOT NULL DEFAULT '[]',
  "optionOrders"  JSONB            NOT NULL DEFAULT '{}',
  "startedAt"     TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  "submittedAt"   TIMESTAMPTZ,
  score           DOUBLE PRECISION,
  "maxScore"      DOUBLE PRECISION
);

-- ── attempt_answers ──────────────────────────────────────────
CREATE TABLE attempt_answers (
  id                SERIAL  PRIMARY KEY,
  attempt_id        INTEGER NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  question_id       INTEGER NOT NULL REFERENCES questions(id)     ON DELETE CASCADE,
  "selectedOptions" JSONB   NOT NULL DEFAULT '[]',
  UNIQUE (attempt_id, question_id)
);

-- ── practical_activities ─────────────────────────────────────
CREATE TABLE practical_activities (
  id                  SERIAL        PRIMARY KEY,
  subject_id          INTEGER       NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id        INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  title               VARCHAR(300)  NOT NULL,
  "activityType"      VARCHAR(100)  NOT NULL DEFAULT 'kolokvijum',
  description         TEXT          NOT NULL DEFAULT '',
  "visibleFrom"       TIMESTAMPTZ,
  "uploadsOpenAt"     TIMESTAMPTZ,
  "uploadsCloseAt"    TIMESTAMPTZ,
  "allowedMimeTypes"  JSONB         NOT NULL DEFAULT '[]',
  "maxFileSizeMb"     SMALLINT      NOT NULL DEFAULT 10,
  "scoreColumnId"     INTEGER,
  "createdAt"         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── activity_attachments ─────────────────────────────────────
CREATE TABLE activity_attachments (
  id           SERIAL        PRIMARY KEY,
  activity_id  INTEGER       NOT NULL REFERENCES practical_activities(id) ON DELETE CASCADE,
  "fileId"     VARCHAR(512)  NOT NULL,
  "fileName"   VARCHAR(300)  NOT NULL,
  "mimeType"   VARCHAR(127)  NOT NULL DEFAULT 'application/octet-stream',
  size         INTEGER       NOT NULL DEFAULT 0,
  "uploadedAt" TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── activity_submissions ─────────────────────────────────────
CREATE TABLE activity_submissions (
  id            SERIAL           PRIMARY KEY,
  activity_id   INTEGER          NOT NULL REFERENCES practical_activities(id) ON DELETE CASCADE,
  student_id    INTEGER          NOT NULL REFERENCES students(id)             ON DELETE CASCADE,
  score         DOUBLE PRECISION,
  comment       TEXT,
  "submittedAt" TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  "updatedAt"   TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  UNIQUE (activity_id, student_id)
);

-- ── submission_files ─────────────────────────────────────────
CREATE TABLE submission_files (
  id            SERIAL        PRIMARY KEY,
  submission_id INTEGER       NOT NULL REFERENCES activity_submissions(id) ON DELETE CASCADE,
  "fileId"      VARCHAR(512)  NOT NULL,
  "fileName"    VARCHAR(300)  NOT NULL,
  "mimeType"    VARCHAR(127)  NOT NULL DEFAULT 'application/octet-stream',
  size          INTEGER       NOT NULL DEFAULT 0,
  "uploadedAt"  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
