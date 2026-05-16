-- Knowledge module migration
-- Tabele: question_banks, questions, question_options,
--         quizzes, quiz_questions, quiz_attempts, attempt_answers,
--         practical_activities, activity_attachments,
--         activity_submissions, submission_files

-- ── Question Banks ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS question_banks (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(200)  NOT NULL,
  subject_id    INTEGER       NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  assistant_id  INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "createdAt"   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_question_banks_subject   ON question_banks(subject_id);
CREATE INDEX IF NOT EXISTS idx_question_banks_assistant ON question_banks(assistant_id);

-- ── Questions ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS questions (
  id           SERIAL PRIMARY KEY,
  bank_id      INTEGER        NOT NULL REFERENCES question_banks(id) ON DELETE CASCADE,
  text         TEXT           NOT NULL,
  type         VARCHAR(20)    NOT NULL DEFAULT 'single',   -- single | multiple | truefalse
  points       DOUBLE PRECISION NOT NULL DEFAULT 1,
  explanation  TEXT,
  position     INTEGER        NOT NULL DEFAULT 0,
  "createdAt"  TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_questions_bank ON questions(bank_id);

-- ── Question Options ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS question_options (
  id           SERIAL PRIMARY KEY,
  question_id  INTEGER      NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  text         VARCHAR(500) NOT NULL,
  is_correct   BOOLEAN      NOT NULL DEFAULT FALSE,
  position     INTEGER      NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_question_options_question ON question_options(question_id);

-- ── Quizzes ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quizzes (
  id                SERIAL PRIMARY KEY,
  title             VARCHAR(300)     NOT NULL,
  subject_id        INTEGER          NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  assistant_id      INTEGER          NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "opensAt"         TIMESTAMPTZ,
  "closesAt"        TIMESTAMPTZ,
  "durationMinutes" INTEGER,
  "maxAttempts"     SMALLINT         NOT NULL DEFAULT 1,
  "shuffleQuestions" BOOLEAN         NOT NULL DEFAULT FALSE,
  "shuffleOptions"  BOOLEAN          NOT NULL DEFAULT FALSE,
  "showResultsAfter" VARCHAR(20)     NOT NULL DEFAULT 'submission',  -- submission | closing
  "scoreColumnId"   INTEGER,
  "createdAt"       TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  "updatedAt"       TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quizzes_subject      ON quizzes(subject_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_opens_closes ON quizzes(subject_id, "opensAt", "closesAt");

-- ── Quiz Questions ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quiz_questions (
  id          SERIAL PRIMARY KEY,
  quiz_id     INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE RESTRICT,
  position    INTEGER NOT NULL DEFAULT 0,
  UNIQUE(quiz_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz ON quiz_questions(quiz_id);

-- ── Quiz Attempts ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id              SERIAL PRIMARY KEY,
  quiz_id         INTEGER          NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  student_id      INTEGER          NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  "questionOrder" JSONB            NOT NULL DEFAULT '[]',
  "optionOrders"  JSONB            NOT NULL DEFAULT '{}',
  "startedAt"     TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  "submittedAt"   TIMESTAMPTZ,
  score           DOUBLE PRECISION,
  "maxScore"      DOUBLE PRECISION
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_quiz_student ON quiz_attempts(quiz_id, student_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_student      ON quiz_attempts(student_id);

-- ── Attempt Answers ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS attempt_answers (
  id                SERIAL PRIMARY KEY,
  attempt_id        INTEGER NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  question_id       INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  "selectedOptions" JSONB   NOT NULL DEFAULT '[]',
  UNIQUE(attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_attempt_answers_attempt ON attempt_answers(attempt_id);

-- ── Practical Activities ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS practical_activities (
  id                 SERIAL PRIMARY KEY,
  subject_id         INTEGER      NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  assistant_id       INTEGER      NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  title              VARCHAR(300) NOT NULL,
  "activityType"     VARCHAR(100) NOT NULL DEFAULT 'kolokvijum',
  description        TEXT         NOT NULL DEFAULT '',
  "visibleFrom"      TIMESTAMPTZ,
  "uploadsOpenAt"    TIMESTAMPTZ,
  "uploadsCloseAt"   TIMESTAMPTZ,
  "allowedMimeTypes" JSONB        NOT NULL DEFAULT '[]',
  "maxFileSizeMb"    SMALLINT     NOT NULL DEFAULT 10,
  "scoreColumnId"    INTEGER,
  "createdAt"        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  "updatedAt"        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_practical_activities_subject ON practical_activities(subject_id);

-- ── Activity Attachments ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS activity_attachments (
  id           SERIAL PRIMARY KEY,
  activity_id  INTEGER      NOT NULL REFERENCES practical_activities(id) ON DELETE CASCADE,
  "fileId"     VARCHAR(512) NOT NULL,
  "fileName"   VARCHAR(300) NOT NULL,
  "mimeType"   VARCHAR(127) NOT NULL DEFAULT 'application/octet-stream',
  size         INTEGER      NOT NULL DEFAULT 0,
  "uploadedAt" TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_attachments_activity ON activity_attachments(activity_id);

-- ── Activity Submissions ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS activity_submissions (
  id           SERIAL PRIMARY KEY,
  activity_id  INTEGER          NOT NULL REFERENCES practical_activities(id) ON DELETE CASCADE,
  student_id   INTEGER          NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  score        DOUBLE PRECISION,
  comment      TEXT,
  "submittedAt" TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  UNIQUE(activity_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_activity_submissions_activity ON activity_submissions(activity_id);

-- ── Submission Files ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS submission_files (
  id            SERIAL PRIMARY KEY,
  submission_id INTEGER      NOT NULL REFERENCES activity_submissions(id) ON DELETE CASCADE,
  "fileId"      VARCHAR(512) NOT NULL,
  "fileName"    VARCHAR(300) NOT NULL,
  "mimeType"    VARCHAR(127) NOT NULL DEFAULT 'application/octet-stream',
  size          INTEGER      NOT NULL DEFAULT 0,
  "uploadedAt"  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submission_files_submission ON submission_files(submission_id);
