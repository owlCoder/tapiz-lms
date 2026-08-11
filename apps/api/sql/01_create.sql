-- ============================================================
-- 01_create.sql  —  Schema creation (tables + constraints only)
-- Run this first, then run 02_indexes.sql
-- ============================================================

-- ── universities ─────────────────────────────────────────────
CREATE TABLE universities (
  id                       SERIAL        PRIMARY KEY,
  name                     TEXT          NOT NULL,
  short_name               TEXT          NOT NULL,
  city                     TEXT,
  country                  TEXT                     DEFAULT 'Serbia',
  contact_email            TEXT,
  website                  TEXT,
  plan                     TEXT          NOT NULL    DEFAULT 'starter',
  license_active           BOOLEAN                  DEFAULT FALSE,
  license_expires_at       TIMESTAMPTZ,
  license_updated_at       TIMESTAMPTZ,
  license_id               INTEGER,
  is_active                BOOLEAN                  DEFAULT TRUE,
  created_at               TIMESTAMPTZ              DEFAULT NOW(),
  -- Opt-in BYOS (Bring Your Own Storage, institution plan only) — status mirror
  -- of the storage service's provider_scope_bindings (HttpStorageAdminClient.ts).
  byos_storage_enabled     BOOLEAN                  DEFAULT FALSE,
  byos_storage_provider_id TEXT,
  -- Per-university retention overrides (months). NULL = use the global default constant
  -- in RetentionService.ts. Keep in sync with RETENTION.md.
  notification_retention_months          INTEGER,
  activity_log_retention_months          INTEGER,
  audit_log_retention_months             INTEGER,
  office_hours_retention_months          INTEGER,
  quiz_attempt_payload_retention_months  INTEGER
);

-- ── faculties ────────────────────────────────────────────────
CREATE TABLE faculties (
  id                       SERIAL        PRIMARY KEY,
  university_id            INTEGER       NOT NULL REFERENCES universities(id),
  name                     TEXT          NOT NULL,
  short_name               TEXT          NOT NULL,
  city                     TEXT,
  contact_email            TEXT,
  website                  TEXT,
  plan                     TEXT          NOT NULL    DEFAULT 'starter',
  license_active           BOOLEAN                  DEFAULT FALSE,
  license_expires_at       TIMESTAMPTZ,
  license_updated_at       TIMESTAMPTZ,
  license_id               INTEGER,
  is_active                BOOLEAN                  DEFAULT TRUE,
  logo_url                 TEXT,
  created_at               TIMESTAMPTZ              DEFAULT NOW(),
  byos_storage_enabled     BOOLEAN                  DEFAULT FALSE,
  byos_storage_provider_id TEXT
);

-- ── departments ──────────────────────────────────────────────
CREATE TABLE departments (
  id           SERIAL  PRIMARY KEY,
  faculty_id   INTEGER NOT NULL REFERENCES faculties(id),
  name         TEXT    NOT NULL,
  short_name   TEXT,
  is_active    BOOLEAN DEFAULT TRUE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ── chairs ───────────────────────────────────────────────────
CREATE TABLE chairs (
  id             SERIAL  PRIMARY KEY,
  department_id  INTEGER NOT NULL REFERENCES departments(id),
  name           TEXT    NOT NULL,
  short_name     TEXT,
  is_active      BOOLEAN DEFAULT TRUE,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── study_programs ───────────────────────────────────────────
CREATE TABLE study_programs (
  id           SERIAL        PRIMARY KEY,
  faculty_id   INTEGER       NOT NULL REFERENCES faculties(id),
  name         TEXT          NOT NULL,
  short_name   VARCHAR(20)   NOT NULL,
  full_name    TEXT,
  english_name TEXT,
  is_active    BOOLEAN                  DEFAULT TRUE,
  created_at   TIMESTAMPTZ              DEFAULT NOW()
);

-- ── super_admins ─────────────────────────────────────────────
CREATE TABLE super_admins (
  id                    SERIAL        PRIMARY KEY,
  email                 TEXT          NOT NULL UNIQUE,
  password_hash         TEXT          NOT NULL,
  first_name            TEXT          NOT NULL,
  last_name             TEXT          NOT NULL,
  two_factor_enabled    BOOLEAN                DEFAULT TRUE,
  two_factor_method     TEXT                   DEFAULT 'totp',
  totp_secret           TEXT,
  totp_recovery_codes   TEXT,
  last_login_at         TIMESTAMPTZ,
  is_active             BOOLEAN                DEFAULT TRUE,
  created_at            TIMESTAMPTZ            DEFAULT NOW()
);


-- ── licenses ─────────────────────────────────────────────────
CREATE TABLE licenses (
  id                    SERIAL        PRIMARY KEY,
  key                   VARCHAR(32)   NOT NULL UNIQUE,
  plan                  VARCHAR(32)   NOT NULL CHECK (plan IN ('starter','pro','institution')),
  status                VARCHAR(24)   NOT NULL DEFAULT 'unused' CHECK (status IN ('unused','active','revoked','expired','deactivated')),
  max_subjects          INTEGER,
  -- Negotiated per-license storage override; NULL falls back to the plan's
  -- plan_definitions.max_storage_bytes (see licenseShared.resolveStorageQuotaBytes).
  max_storage_bytes     BIGINT,
  bound_type            VARCHAR(24)   CHECK (bound_type IN ('faculty','university')),
  bound_id              INTEGER,
  issued_to_email       TEXT,
  notes                 TEXT,
  discount_note         TEXT,
  is_trial              BOOLEAN       NOT NULL DEFAULT FALSE,
  trial_days            INTEGER,
  issued_by             INTEGER       REFERENCES super_admins(id) ON DELETE SET NULL,
  issued_at             TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  activated_at          TIMESTAMPTZ,
  expires_at            TIMESTAMPTZ,
  revoked_at            TIMESTAMPTZ,
  revoked_reason        TEXT,
  supersedes_license_id INTEGER       REFERENCES licenses(id) ON DELETE SET NULL,
  created_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

ALTER TABLE universities
  ADD CONSTRAINT universities_license_id_fkey
  FOREIGN KEY (license_id) REFERENCES licenses(id) ON DELETE SET NULL;

ALTER TABLE faculties
  ADD CONSTRAINT faculties_license_id_fkey
  FOREIGN KEY (license_id) REFERENCES licenses(id) ON DELETE SET NULL;

-- ── faculty_managers ─────────────────────────────────────────
CREATE TABLE faculty_managers (
  id                    SERIAL        PRIMARY KEY,
  faculty_id            INTEGER       NOT NULL REFERENCES faculties(id),
  email                 TEXT          NOT NULL UNIQUE,
  password_hash         TEXT          NOT NULL,
  first_name            TEXT          NOT NULL,
  last_name             TEXT          NOT NULL,
  two_factor_enabled    BOOLEAN                DEFAULT TRUE,
  two_factor_method     TEXT                   DEFAULT 'totp',
  totp_secret           TEXT,
  totp_recovery_codes   TEXT,
  last_login_at         TIMESTAMPTZ,
  is_active             BOOLEAN                DEFAULT TRUE,
  created_at            TIMESTAMPTZ            DEFAULT NOW()
);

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
  "createdAt"           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  -- Institutional affiliation (nullable)
  "universityId"        INTEGER                REFERENCES universities(id),
  "facultyId"           INTEGER                REFERENCES faculties(id),
  "departmentId"        INTEGER                REFERENCES departments(id) ON DELETE SET NULL,
  "chairId"             INTEGER                REFERENCES chairs(id) ON DELETE SET NULL,
  -- Per-assistant opt-in toggles for automatic emails (Settings > Notifications)
  "sessionSummaryEmailEnabled" BOOLEAN NOT NULL DEFAULT FALSE,
  "weeklyDigestEmailEnabled"   BOOLEAN NOT NULL DEFAULT FALSE
);

-- ── subjects ─────────────────────────────────────────────────
CREATE TABLE subjects (
  id                    SERIAL        PRIMARY KEY,
  name                  VARCHAR(200)  NOT NULL,
  code                  VARCHAR(20)   NOT NULL,
  academic_year         VARCHAR(9)    NOT NULL DEFAULT '',
  "absenceThreshold"    INTEGER       NOT NULL DEFAULT 5,
  -- Optional per-subject minimum attendance %; NULL means no minimum enforced.
  -- Bounds are enforced in Zod/SubjectBaseService, not by a CHECK constraint.
  "minAttendancePct"    INTEGER,
  "sessionTypeLimits"   JSONB         NOT NULL DEFAULT '{}',
  "isActive"            BOOLEAN       NOT NULL DEFAULT TRUE,
  "allowSelfEnrollment" BOOLEAN       NOT NULL DEFAULT FALSE,
  "enrollCode"          VARCHAR(12),
  sort_order            INTEGER       NOT NULL DEFAULT 0,
  smer                  VARCHAR(10)   NOT NULL DEFAULT 'PR',
  "createdAt"           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  assistant_id          INTEGER       NOT NULL REFERENCES assistants(id),
  -- Optional department link (faculty-manager cross-department analytics). Nullable:
  -- existing subjects read as "Unassigned" in the breakdown, no backfill needed.
  department_id         INTEGER       REFERENCES departments(id)   ON DELETE SET NULL,
  -- Optional study-program link, distinct from the free-text `smer` code above (which is
  -- not a validated FK). Drives "auto-include all subjects of this program" in timetable.
  study_program_id      INTEGER       REFERENCES study_programs(id) ON DELETE SET NULL,
  -- Weekly teaching-load fond ("fond časova", e.g. 2+2+0) driving MILP activity generation —
  -- { lecture?, exercise_auditory?, exercise_computer? } in hours/week. Empty default keeps
  -- existing subjects unaffected until a faculty manager opts one in.
  weekly_hours          JSONB         NOT NULL DEFAULT '{}',
  CONSTRAINT subjects_name_code_year_unique UNIQUE (name, code, academic_year),
  CONSTRAINT uq_subjects_enroll_code UNIQUE ("enrollCode")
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
  "isApproved"          BOOLEAN       NOT NULL DEFAULT FALSE,
  "twoFactorEnabled"    BOOLEAN       NOT NULL DEFAULT FALSE,
  "twoFactorMethod"     VARCHAR(10)   NOT NULL DEFAULT 'email',
  "totpSecret"          TEXT,
  "totpRecoveryCodes"   TEXT,
  grupa                 SMALLINT,
  "createdAt"           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  -- Institutional affiliation (nullable)
  "universityId"        INTEGER                REFERENCES universities(id),
  "facultyId"           INTEGER                REFERENCES faculties(id),
  -- Admin override: exempts this row from the (smer, indexNumber, enrollmentYear)
  -- uniqueness guard for the rare but valid case of two students sharing an index.
  "allowDuplicateIndex" BOOLEAN       NOT NULL DEFAULT FALSE,
  -- Notification snooze (#86). While set and in the future the unread badge reads 0.
  -- Notifications are still created and still listed; only the count is muted, so nothing
  -- is lost when the snooze expires.
  notifications_snoozed_until TIMESTAMPTZ
);

-- Uniqueness of (smer, indexNumber, enrollmentYear) is enforced by a PARTIAL
-- unique index (not a table constraint) so flagged duplicates can coexist.
-- See 02_indexes.sql: unique_student_enrollment.

-- ── sessions ─────────────────────────────────────────────────
CREATE TABLE sessions (
  id               SERIAL        PRIMARY KEY,
  "sessionNumber"  INTEGER       NOT NULL,
  "qrToken"        VARCHAR(255)  NOT NULL,
  "qrExpiresAt"    TIMESTAMPTZ   NOT NULL,
  "isActive"       BOOLEAN       NOT NULL DEFAULT TRUE,
  "sessionType"    VARCHAR(50)   NOT NULL DEFAULT 'Računarske vežbe',
  "createdAt"      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  subject_id       INTEGER       NOT NULL REFERENCES subjects(id),
  assistant_id     INTEGER       NOT NULL REFERENCES assistants(id),
  CONSTRAINT uq_sessions_subject_assistant_number_type UNIQUE (subject_id, assistant_id, "sessionNumber", "sessionType")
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

-- ── notifications (broadcast model) ──────────────────────────
-- One row per send action. Recipients determined by enrollment or target_student_id.
CREATE TABLE notifications (
  id                SERIAL       PRIMARY KEY,
  subject_id        INTEGER               REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id      INTEGER               REFERENCES assistants(id) ON DELETE SET NULL,
  type              VARCHAR(50)  NOT NULL DEFAULT 'ABSENCE_WARNING',
  message           TEXT         NOT NULL,
  -- NULL = broadcast to all enrolled; non-null = targeted to one student
  target_student_id INTEGER               REFERENCES students(id)   ON DELETE CASCADE,
  "createdAt"       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ── notification_reads ───────────────────────────────────────
-- Tracks per-student read status. Absence of row = unread.
CREATE TABLE notification_reads (
  notification_id  INTEGER      NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  student_id       INTEGER      NOT NULL REFERENCES students(id)      ON DELETE CASCADE,
  "readAt"         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  PRIMARY KEY (notification_id, student_id)
);

-- ── score_sheets ─────────────────────────────────────────────
CREATE TABLE score_sheets (
  id              SERIAL        PRIMARY KEY,
  name            VARCHAR(200)  NOT NULL,
  "academicYear"  VARCHAR(20)   NOT NULL,
  "isActive"      BOOLEAN       NOT NULL DEFAULT TRUE,
  is_locked       BOOLEAN       NOT NULL DEFAULT FALSE,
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
  position        INTEGER       NOT NULL DEFAULT 0,
  "maxPoints"     DOUBLE PRECISION,
  "passThreshold" DOUBLE PRECISION,
  "isHidden"      BOOLEAN       NOT NULL DEFAULT FALSE,
  sheet_id        INTEGER       NOT NULL REFERENCES score_sheets(id) ON DELETE CASCADE,
  -- Student-facing publication controls (#22), deliberately separate from "isHidden" above,
  -- which stays an assistant-side grid collapse: hiding a column in your own view must not
  -- unpublish it for students, and vice versa.
  --   student_visible = FALSE -> never shown to students (assistant still grades it)
  --   release_at      > now() -> withheld until that moment, then shown automatically
  -- Defaults preserve today's behavior for every existing column. Evaluated on read in
  -- StudentSheetQueryService (not a cron); the sheet view caches 5 min, so a scheduled
  -- release lands within that window.
  student_visible BOOLEAN       NOT NULL DEFAULT TRUE,
  release_at      TIMESTAMPTZ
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
  "publicToken"       VARCHAR(64)   NOT NULL UNIQUE,
  "isActive"          BOOLEAN       NOT NULL DEFAULT TRUE,
  "isResultsPublic"   BOOLEAN       NOT NULL DEFAULT FALSE,
  "openAt"      TIMESTAMPTZ,
  "closeAt"     TIMESTAMPTZ,
  assistant_id  INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  subject_id    INTEGER       NULL REFERENCES subjects(id) ON DELETE CASCADE,
  "createdAt"   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── form_shares ──────────────────────────────────────────────
CREATE TABLE form_shares (
  id           SERIAL      PRIMARY KEY,
  form_id      INTEGER     NOT NULL REFERENCES forms(id)      ON DELETE CASCADE,
  assistant_id INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  permission   VARCHAR(8)  NOT NULL,
  shared_by    INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
  -- Set for authenticated student submits (Google-Forms style); NULL for anonymous public-token submits.
  student_id    INTEGER      REFERENCES students(id) ON DELETE SET NULL,
  answers       JSONB        NOT NULL DEFAULT '{}',
  "submittedAt" TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  ip            VARCHAR(45)
);

-- ── posts ────────────────────────────────────────────────────
CREATE TABLE posts (
  id                      SERIAL        PRIMARY KEY,
  title                   VARCHAR(300)  NOT NULL,
  content                 TEXT          NOT NULL,
  "isPublished"           BOOLEAN       NOT NULL DEFAULT FALSE,
  subject_id              INTEGER       NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id            INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  publish_at              TIMESTAMPTZ   NULL,
  expires_at              TIMESTAMPTZ   NULL,
  lock_after              TIMESTAMPTZ   NULL,
  notify_on_publish       BOOLEAN       NOT NULL DEFAULT FALSE,
  publish_to_all_groups   BOOLEAN       NOT NULL DEFAULT FALSE,
  -- Optional lightweight poll attached to this post (see poll_options/poll_votes below).
  poll_closes_at          TIMESTAMPTZ   NULL,
  -- Pinned/priority announcements (#75). A timestamp rather than a boolean so several pinned
  -- posts keep a stable order among themselves (most recently pinned first). NULL = not pinned.
  pinned_at               TIMESTAMPTZ   NULL,
  "createdAt"             TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"             TIMESTAMPTZ   NOT NULL DEFAULT NOW()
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

-- ── poll_options / poll_votes ────────────────────────────────
-- Lightweight yes/no or multiple-choice poll attached to a post (posts.poll_closes_at
-- above). vote_count is a denormalized counter, incremented/decremented atomically
-- alongside poll_votes writes — feed/detail reads only this column, never COUNT(*)
-- over poll_votes.
CREATE TABLE poll_options (
  id         SERIAL       PRIMARY KEY,
  post_id    INTEGER      NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  label      VARCHAR(200) NOT NULL,
  position   SMALLINT     NOT NULL DEFAULT 0,
  vote_count INTEGER      NOT NULL DEFAULT 0
);

-- One row per student per post — composite PK is the only guard against double-voting.
-- A re-vote UPDATEs this row in place; no history of past votes is kept.
CREATE TABLE poll_votes (
  post_id    INTEGER     NOT NULL REFERENCES posts(id)        ON DELETE CASCADE,
  student_id INTEGER     NOT NULL REFERENCES students(id)     ON DELETE CASCADE,
  option_id  INTEGER     NOT NULL REFERENCES poll_options(id)  ON DELETE CASCADE,
  voted_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, student_id)
);

-- ── materials ────────────────────────────────────────────────
CREATE TABLE materials (
  id                 SERIAL        PRIMARY KEY,
  title              VARCHAR(300)  NOT NULL,
  description        TEXT          NOT NULL DEFAULT '',
  folder             VARCHAR(200)  NOT NULL DEFAULT '',
  "sortOrder"        INTEGER       NOT NULL DEFAULT 0,
  subject_id         INTEGER       NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id       INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  is_published       BOOLEAN       NOT NULL DEFAULT FALSE,
  is_locked          BOOLEAN       NOT NULL DEFAULT FALSE,
  publish_at         TIMESTAMPTZ   NULL,
  expires_at         TIMESTAMPTZ   NULL,
  lock_after         TIMESTAMPTZ   NULL,
  notify_on_publish  BOOLEAN       NOT NULL DEFAULT FALSE,
  "createdAt"        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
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

-- ── question_bank_subjects ───────────────────────────────────
CREATE TABLE question_bank_subjects (
  id                      SERIAL       PRIMARY KEY,
  bank_id                 INTEGER      NOT NULL REFERENCES question_banks(id) ON DELETE CASCADE,
  subject_id              INTEGER      NOT NULL REFERENCES subjects(id)       ON DELETE CASCADE,
  linked_by_assistant_id  INTEGER      REFERENCES assistants(id)              ON DELETE SET NULL,
  "linkedAt"              TIMESTAMPTZ  NOT NULL DEFAULT NOW()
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
  "showDetailedResults" BOOLEAN        NOT NULL DEFAULT TRUE,
  "scoreColumnId"     INTEGER,
  "penaltyPercent"    DOUBLE PRECISION,
  "drawCount"         INTEGER,
  -- Random-draw pool: 'fixed' keeps the hand-picked quiz_questions list, otherwise questions
  -- are drawn per attempt from a bank, optionally narrowed to a set of tag ids.
  "drawMode"          VARCHAR(20)      NOT NULL DEFAULT 'fixed',
  "drawBankId"        INTEGER          REFERENCES question_banks(id) ON DELETE SET NULL,
  "drawTagIds"        JSONB,
  -- Practice mode (#42): ungraded self-study with unlimited retries. Two service-layer effects,
  -- the maxAttempts guard is skipped and scoreColumnId is forced NULL, so the submit buffer's
  -- existing "no column -> don't sync a grade" path applies.
  "isPractice"        BOOLEAN          NOT NULL DEFAULT FALSE,
  "createdAt"         TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  "updatedAt"         TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

-- ── quiz_questions ───────────────────────────────────────────
CREATE TABLE quiz_questions (
  id          SERIAL  PRIMARY KEY,
  quiz_id     INTEGER NOT NULL REFERENCES quizzes(id)   ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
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
  "maxScore"      DOUBLE PRECISION,
  "draftAnswers"  JSONB            DEFAULT '{}'
);
-- Sprečava višestruke aktivne pokušaje za isti student/kviz
CREATE UNIQUE INDEX uq_quiz_attempt_active
  ON quiz_attempts (quiz_id, student_id)
  WHERE "submittedAt" IS NULL;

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
  "uploadedAt"  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  -- SHA-256 hex of raw file bytes, computed at upload time — "Tapiz AntiCheat"
  -- exact-match duplicate detection within one practical activity. Nullable:
  -- files uploaded before this column existed simply have no hash.
  "contentHash" VARCHAR(64)
);

-- ── assistant_todos ──────────────────────────────────────────
CREATE TABLE assistant_todos (
  id           SERIAL        PRIMARY KEY,
  assistant_id INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  content      TEXT          NOT NULL,
  is_done      BOOLEAN       NOT NULL DEFAULT FALSE,
  position     INTEGER       NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- NOTE: incidents / incident_updates / uptime_checks su preseljeni u zaseban
-- status sajt (tapiz-cloud-status, sopstvena baza). Vidi tu app za njihovu šemu.

-- ── question_tags ─────────────────────────────────────────────
CREATE TABLE question_tags (
  id       SERIAL       PRIMARY KEY,
  bank_id  INTEGER      NOT NULL REFERENCES question_banks(id) ON DELETE CASCADE,
  name     VARCHAR(50)  NOT NULL,
  color    VARCHAR(7)   NOT NULL DEFAULT '#6366f1',
  UNIQUE(bank_id, name)
);

CREATE TABLE question_tag_assignments (
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  tag_id      INTEGER NOT NULL REFERENCES question_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, tag_id)
);

-- ── material_public_tokens ────────────────────────────────────
CREATE TABLE material_public_tokens (
  id          SERIAL      PRIMARY KEY,
  token       UUID        NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  material_id INTEGER     NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -- news_posts -----------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'news_post_type') THEN
    CREATE TYPE news_post_type AS ENUM ('maintenance', 'news', 'info');
  END IF;
END $$;

CREATE TABLE news_posts (
  id                SERIAL         PRIMARY KEY,
  title             VARCHAR(220)   NOT NULL,
  summary           TEXT           NOT NULL,
  content_markdown  TEXT           NOT NULL,
  type              news_post_type NOT NULL DEFAULT 'news',
  is_published      BOOLEAN        NOT NULL DEFAULT FALSE,
  author_id         INTEGER                 REFERENCES super_admins(id) ON DELETE SET NULL,
  author_role       VARCHAR(30)    NOT NULL DEFAULT 'super_admin',
  created_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  published_at      TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_news_posts_published   ON news_posts(is_published, published_at);
CREATE INDEX IF NOT EXISTS idx_news_posts_created_at  ON news_posts(created_at);

-- ── audit_logs ───────────────────────────────────────────────
CREATE TYPE audit_action AS ENUM (
  'login', 'logout', 'password_reset', 'two_factor_enabled', 'two_factor_disabled',
  'session_created', 'session_updated', 'session_deleted',
  'attendance_added', 'attendance_removed',
  'student_activated', 'student_deactivated', 'student_faculty_changed',
  'assistant_activated', 'assistant_deactivated', 'assistant_institution_changed', 'assistant_plan_changed',
  'sheet_created', 'sheet_deleted', 'sheet_locked', 'sheet_unlocked',
  'form_created', 'form_deleted',
  'quiz_created', 'quiz_deleted', 'quiz_published',
  'assistant_created', 'department_created', 'department_archived', 'chair_created', 'chair_archived',
  'faculty_created', 'faculty_deleted', 'university_created', 'university_deleted',
  'manager_created', 'manager_deleted',
  'student_approved',
  'license_issued', 'license_activated', 'license_revoked', 'license_deactivated',
  'license_reactivated', 'license_extended', 'license_upgraded', 'license_expired', 'license_sent',
  'invoice_created', 'invoice_updated', 'invoice_issued', 'invoice_paid', 'invoice_voided',
  'api_contract_version_created', 'api_contract_version_updated', 'api_contract_change_created',
  'api_change_subscription_updated', 'data_quality_run_started', 'data_quality_exception_updated',
  'data_quality_remediation_created', 'data_quality_remediation_approved',
  'data_quality_remediation_applied', 'data_quality_remediation_rolled_back'
);

CREATE TABLE audit_logs (
  id          SERIAL        PRIMARY KEY,
  actor_id    INTEGER       NOT NULL,
  actor_role  VARCHAR(30)   NOT NULL,
  faculty_id  INTEGER       REFERENCES faculties(id) ON DELETE SET NULL,
  action      audit_action  NOT NULL,
  entity_type VARCHAR(60),
  entity_id   INTEGER,
  meta        TEXT,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── content_drafts (autosave, 7-day TTL) ─────────────────────
CREATE TABLE content_drafts (
  id           SERIAL        PRIMARY KEY,
  entity_type  VARCHAR(30)   NOT NULL,
  entity_id    INTEGER       NULL,
  assistant_id INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  subject_id   INTEGER       NULL     REFERENCES subjects(id)   ON DELETE CASCADE,
  content      JSONB         NOT NULL DEFAULT '{}',
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  expires_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW() + INTERVAL '7 days'
);
-- NULL entity_id needs two partial indexes (PostgreSQL NULL ≠ NULL in UNIQUE)
CREATE UNIQUE INDEX uq_content_drafts_entity_non_null
  ON content_drafts(entity_type, entity_id, assistant_id)
  WHERE entity_id IS NOT NULL;
CREATE UNIQUE INDEX uq_content_drafts_entity_null
  ON content_drafts(entity_type, assistant_id)
  WHERE entity_id IS NULL;

-- ── office_hours_slots ────────────────────────────────────────
CREATE TABLE office_hours_slots (
  id           SERIAL       PRIMARY KEY,
  assistant_id INTEGER      NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  subject_id   INTEGER      NULL     REFERENCES subjects(id)   ON DELETE SET NULL,
  starts_at    TIMESTAMPTZ  NOT NULL,
  ends_at      TIMESTAMPTZ  NOT NULL,
  location     VARCHAR(200) NOT NULL DEFAULT '',
  max_bookings SMALLINT     NOT NULL DEFAULT 1,
  is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
  notes        TEXT         NOT NULL DEFAULT '',
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE office_hours_bookings (
  id           SERIAL       PRIMARY KEY,
  slot_id      INTEGER      NOT NULL REFERENCES office_hours_slots(id) ON DELETE CASCADE,
  student_id   INTEGER      NOT NULL REFERENCES students(id)           ON DELETE CASCADE,
  status       VARCHAR(20)  NOT NULL DEFAULT 'confirmed',
  note         TEXT         NOT NULL DEFAULT '',
  booked_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ  NULL,
  UNIQUE(slot_id, student_id)
);

-- ── activity_logs ─────────────────────────────────────────────
CREATE TYPE activity_log_entity AS ENUM (
  'post', 'material', 'quiz', 'form', 'session', 'scoresheet', 'practical'
);

CREATE TYPE activity_log_action AS ENUM (
  'created', 'updated', 'deleted', 'published', 'unpublished',
  'locked', 'graded', 'submitted'
);

CREATE TABLE activity_logs (
  id           SERIAL                PRIMARY KEY,
  assistant_id INTEGER               NULL REFERENCES assistants(id) ON DELETE SET NULL,
  faculty_id   INTEGER               NULL,
  subject_id   INTEGER               NULL REFERENCES subjects(id)   ON DELETE SET NULL,
  entity       activity_log_entity   NOT NULL,
  action       activity_log_action   NOT NULL,
  entity_id    INTEGER               NULL,
  entity_title VARCHAR(300)          NOT NULL DEFAULT '',
  created_at   TIMESTAMPTZ           NOT NULL DEFAULT NOW()
);

-- ── documents feature ─────────────────────────────────────────
-- Subject root + at most one folder level; documents stored as Tiptap JSON.
CREATE TABLE document_folders (
  id           SERIAL       PRIMARY KEY,
  subject_id   INTEGER      NOT NULL REFERENCES subjects(id)         ON DELETE CASCADE,
  parent_id    INTEGER      NULL     REFERENCES document_folders(id) ON DELETE CASCADE,
  name         VARCHAR(200) NOT NULL,
  assistant_id INTEGER      NOT NULL REFERENCES assistants(id)       ON DELETE CASCADE,
  sort_order   INTEGER      NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE documents (
  id                      SERIAL       PRIMARY KEY,
  title                   VARCHAR(300) NOT NULL,
  subject_id              INTEGER      NOT NULL REFERENCES subjects(id)         ON DELETE CASCADE,
  folder_id               INTEGER      NULL     REFERENCES document_folders(id) ON DELETE SET NULL,
  owner_assistant_id      INTEGER      NOT NULL REFERENCES assistants(id)       ON DELETE CASCADE,
  content                 JSONB        NOT NULL DEFAULT '{"type":"doc","content":[]}'::jsonb,
  header_config           JSONB        NOT NULL DEFAULT '{}'::jsonb,
  footer_config           JSONB        NOT NULL DEFAULT '{}'::jsonb,
  page_config             JSONB        NOT NULL DEFAULT '{}'::jsonb,
  sort_order              INTEGER      NOT NULL DEFAULT 0,
  editing_session_id      UUID         NULL,
  editing_by_assistant_id INTEGER      NULL     REFERENCES assistants(id)       ON DELETE SET NULL,
  editing_expires_at      TIMESTAMPTZ  NULL,
  created_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Exactly one of (document_id, folder_id) is set; folder share inherits to its documents.
CREATE TABLE document_shares (
  id           SERIAL      PRIMARY KEY,
  document_id  INTEGER     NULL REFERENCES documents(id)        ON DELETE CASCADE,
  folder_id    INTEGER     NULL REFERENCES document_folders(id) ON DELETE CASCADE,
  assistant_id INTEGER     NOT NULL REFERENCES assistants(id)   ON DELETE CASCADE,
  permission   VARCHAR(8)  NOT NULL,
  shared_by    INTEGER     NOT NULL REFERENCES assistants(id)   ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT document_shares_target_check CHECK ((document_id IS NOT NULL) <> (folder_id IS NOT NULL))
);

-- ── plan_definitions ─────────────────────────────────────────
CREATE TABLE plan_definitions (
  id           SERIAL       PRIMARY KEY,
  name         VARCHAR(32)  NOT NULL,
  label        VARCHAR(64)  NOT NULL,
  features     JSONB        NOT NULL DEFAULT '[]',
  max_subjects INTEGER,
  -- Default storage quota for the plan; NULL means unlimited.
  max_storage_bytes BIGINT,
  sort_order   INTEGER      NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ── exam registration ────────────────────────────────────────
CREATE TABLE exam_terms (
  id                    SERIAL       PRIMARY KEY,
  subject_id            INTEGER      NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  name                  VARCHAR(200) NOT NULL,
  exam_at               TIMESTAMPTZ  NOT NULL,
  location              VARCHAR(200) NOT NULL DEFAULT '',
  registration_deadline TIMESTAMPTZ,
  max_seats             INTEGER,
  notes                 TEXT         NOT NULL DEFAULT '',
  created_by            INTEGER      NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_exam_terms_subject ON exam_terms (subject_id, exam_at);

CREATE TABLE exam_registrations (
  id                SERIAL      PRIMARY KEY,
  exam_term_id      INTEGER     NOT NULL REFERENCES exam_terms(id) ON DELETE CASCADE,
  student_id        INTEGER     NOT NULL REFERENCES students(id)   ON DELETE CASCADE,
  registered_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  assigned_slot_at  TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_exam_registrations_term_student ON exam_registrations (exam_term_id, student_id);
CREATE INDEX idx_exam_registrations_student ON exam_registrations (student_id);

-- Optional per-term registration gates: every condition must hold on the student's
-- computed scoresheet value (AND-combined, numeric only). No conditions = open term.
CREATE TABLE exam_eligibility_conditions (
  id              SERIAL           PRIMARY KEY,
  exam_term_id    INTEGER          NOT NULL REFERENCES exam_terms(id)    ON DELETE CASCADE,
  sheet_id        INTEGER          NOT NULL REFERENCES score_sheets(id)  ON DELETE CASCADE,
  column_id       INTEGER          NOT NULL REFERENCES score_columns(id) ON DELETE CASCADE,
  operator        VARCHAR(2)       NOT NULL,
  threshold_value DOUBLE PRECISION NOT NULL
);
CREATE INDEX idx_exam_eligibility_term ON exam_eligibility_conditions(exam_term_id);

-- Flat seat list per term: seat_number runs 1..max_seats, one row per registered student.
-- Regenerated wholesale on each "generate seating chart" call — no separate room/layout entity.
CREATE TABLE exam_seat_assignments (
  id            SERIAL      PRIMARY KEY,
  exam_term_id  INTEGER     NOT NULL REFERENCES exam_terms(id) ON DELETE CASCADE,
  student_id    INTEGER     NOT NULL REFERENCES students(id)   ON DELETE CASCADE,
  seat_number   INTEGER     NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX uq_exam_seats_term_student ON exam_seat_assignments (exam_term_id, student_id);
CREATE INDEX idx_exam_seats_term ON exam_seat_assignments (exam_term_id);

-- ── flashcard study sets (student-owned) ────────────────────────
CREATE TABLE flashcard_sets (
  id         SERIAL       PRIMARY KEY,
  name       VARCHAR(200) NOT NULL,
  subject_id INTEGER      NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  student_id INTEGER      NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_flashcard_sets_subject ON flashcard_sets (subject_id);
CREATE INDEX idx_flashcard_sets_student ON flashcard_sets (student_id);

CREATE TABLE flashcards (
  id         SERIAL      PRIMARY KEY,
  set_id     INTEGER     NOT NULL REFERENCES flashcard_sets(id) ON DELETE CASCADE,
  question   TEXT        NOT NULL,
  answer     TEXT        NOT NULL,
  position   INTEGER     NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_flashcards_set ON flashcards (set_id);

-- Public share link (read-only) — same opaque-token pattern as material_public_tokens.
CREATE TABLE flashcard_set_public_tokens (
  id         SERIAL      PRIMARY KEY,
  token      UUID        NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  set_id     INTEGER     NOT NULL REFERENCES flashcard_sets(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_flashcard_set_tokens_set ON flashcard_set_public_tokens (set_id);

-- ── team projects ─────────────────────────────────────────────
CREATE TABLE project_teams (
  id         SERIAL       PRIMARY KEY,
  subject_id INTEGER      NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  name       VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_project_teams_subject ON project_teams (subject_id);

CREATE TABLE project_team_members (
  id         SERIAL      PRIMARY KEY,
  team_id    INTEGER     NOT NULL REFERENCES project_teams(id) ON DELETE CASCADE,
  -- Denormalized subject_id so "one team per student per subject" is a DB constraint.
  subject_id INTEGER     NOT NULL REFERENCES subjects(id)      ON DELETE CASCADE,
  student_id INTEGER     NOT NULL REFERENCES students(id)      ON DELETE CASCADE,
  joined_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX uq_project_team_members_subject_student ON project_team_members (subject_id, student_id);
CREATE INDEX idx_project_team_members_team ON project_team_members (team_id);
CREATE INDEX idx_project_team_members_student ON project_team_members (student_id);

-- ── weekly syllabus plan ──────────────────────────────────────
CREATE TABLE syllabus_weeks (
  id           SERIAL       PRIMARY KEY,
  subject_id   INTEGER      NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  week_number  INTEGER      NOT NULL,
  title        VARCHAR(200) NOT NULL,
  description  TEXT         NOT NULL DEFAULT '',
  material_ids JSONB        NOT NULL DEFAULT '[]',
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX uq_syllabus_weeks_subject_week ON syllabus_weeks (subject_id, week_number);
CREATE INDEX idx_syllabus_weeks_subject ON syllabus_weeks (subject_id);

-- ── migrations ──────────────────────────────────────────────────
-- Applied to dev/prod manually; squash away once confirmed applied everywhere.


ALTER TABLE project_teams
  ADD COLUMN IF NOT EXISTS "scoreColumnId" INTEGER;

ALTER TABLE licenses
  ADD COLUMN IF NOT EXISTS last_reminder_sent_at TIMESTAMPTZ;

ALTER TABLE form_questions
  ADD COLUMN IF NOT EXISTS condition JSONB;

-- ── api_keys ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS api_keys (
  id            SERIAL       PRIMARY KEY,
  name          VARCHAR(150) NOT NULL,
  "keyHash"     VARCHAR(64)  NOT NULL UNIQUE,
  "keyPrefix"   VARCHAR(16)  NOT NULL,
  "universityId" INTEGER     REFERENCES universities(id),
  "facultyId"    INTEGER     REFERENCES faculties(id),
  scopes        TEXT[]       NOT NULL,
  "createdBy"   INTEGER      NOT NULL, -- polymorphic actor id (faculty_manager or super_admin), not FK-enforced
  "createdAt"   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  "lastUsedAt"  TIMESTAMPTZ,
  "revokedAt"   TIMESTAMPTZ,
  "requestCount" BIGINT      NOT NULL DEFAULT 0
);

-- ── storage_quota_alerts ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS storage_quota_alerts (
  scope            VARCHAR(200) PRIMARY KEY,
  last_state       VARCHAR(16)  NOT NULL,
  last_alerted_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ── oauth_grants ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS oauth_grants (
  id            SERIAL       PRIMARY KEY,
  user_id       INTEGER      NOT NULL,
  role          VARCHAR(20)  NOT NULL,
  client_id     VARCHAR(100) NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  last_used_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  revoked_at    TIMESTAMPTZ,
  UNIQUE (user_id, role, client_id)
);
CREATE INDEX IF NOT EXISTS idx_oauth_grants_user ON oauth_grants(user_id, role);

-- ── migrations ──────────────────────────────────────────────────
-- Applied to dev/prod manually; squash away once confirmed applied everywhere.
-- (2026-07-19 post polls + AntiCheat columns are already squashed into the
-- posts/poll_options/poll_votes/submission_files definitions above — this
-- statement-per-line form is what was actually run against dev/prod for that
-- change, kept here only as the applied-migration record.)
CREATE TABLE IF NOT EXISTS poll_options (
  id         SERIAL       PRIMARY KEY,
  post_id    INTEGER      NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  label      VARCHAR(200) NOT NULL,
  position   SMALLINT     NOT NULL DEFAULT 0,
  vote_count INTEGER      NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS poll_votes (
  post_id    INTEGER     NOT NULL REFERENCES posts(id)        ON DELETE CASCADE,
  student_id INTEGER     NOT NULL REFERENCES students(id)     ON DELETE CASCADE,
  option_id  INTEGER     NOT NULL REFERENCES poll_options(id)  ON DELETE CASCADE,
  voted_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, student_id)
);
ALTER TABLE submission_files ADD COLUMN IF NOT EXISTS "contentHash" VARCHAR(64);

-- ── department_quota_allocations ───────────────────────────────
CREATE TABLE IF NOT EXISTS department_quota_allocations (
  id                 SERIAL      PRIMARY KEY,
  department_id      INTEGER     NOT NULL REFERENCES departments(id),
  max_storage_bytes  BIGINT,
  max_license_seats  INTEGER,
  created_by         INTEGER     NOT NULL,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── billing.invoices: widen invoices_number_when_issued to allow void without a number ──
-- The `invoices`/`billing` schema itself predates this file (created outside this squash),
-- so this constraint isn't defined above — only the fix is recorded here (applied to dev+prod
-- 2026-07-19). Voiding a draft (status draft → void) never assigns a number — a draft never had
-- a real document — but the original constraint only exempted status='draft', so `markVoid`
-- crashed with a CHECK violation on any draft void. Now void is exempt too.
ALTER TABLE billing.invoices DROP CONSTRAINT IF EXISTS invoices_number_when_issued;
ALTER TABLE billing.invoices ADD CONSTRAINT invoices_number_when_issued
  CHECK ((number IS NOT NULL) OR (status IN ('draft', 'void')));

-- ── subjects.department_id ────────────────────────────────────
-- Faculty manager cross-department analytics comparison: lets a subject (like an assistant)
-- optionally belong to a department. Nullable — existing subjects get NULL ("Unassigned" in
-- the analytics breakdown), no forced backfill.

-- ── chairs.department_id fix ──────────────────────────────────
-- Original FK had no ON DELETE clause (defaulted to RESTRICT), so deleting a department
-- with existing chairs would DB-error. A chair without its department is meaningless
-- (unlike subjects/assistants, which may legitimately have no department), so CASCADE.
ALTER TABLE chairs DROP CONSTRAINT IF EXISTS chairs_department_id_fkey;
ALTER TABLE chairs ADD CONSTRAINT chairs_department_id_fkey
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE;

-- ── usage_snapshots ─────────────────────────────────────────────
-- Monthly point-in-time capture (`POST /billing/usage-snapshots/run`, CRON_SECRET) of
-- InvoiceService.getUsageSnapshot() output — the persistence layer that makes usage
-- trend/forecast (`GET /admin/billing/usage/:boundType/:boundId/forecast`) possible.
CREATE TABLE IF NOT EXISTS usage_snapshots (
  id                     SERIAL      PRIMARY KEY,
  bound_type             VARCHAR(20) NOT NULL,
  bound_id               INTEGER     NOT NULL,
  active_student_count   INTEGER     NOT NULL,
  storage_bytes_used     BIGINT      NOT NULL,
  storage_bytes_quota    BIGINT,
  captured_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── rooms / room_equipment / resources / resource_bookings ────────────────────────────────
-- Resource Booking feature: generalizes the office-hours slot/booking pattern to bookable
-- physical inventory owned by a faculty. Unlike office-hours slots (multiple simultaneous
-- bookings up to maxBookings), a room/resource is exclusive-use per time window — conflict
-- checking is real interval overlap, enforced in ResourceBookingRepository.
--
-- 2026-07-23: rooms and standalone-bookable equipment are distinct concepts. A room
-- (učionica/amfiteatar/kabinet/lab/sala za odbranu) has its own fixed equipment inventory
-- (`room_equipment` — descriptive only, not separately bookable, no FK to `resources`).
-- Independently-bookable equipment (VR headsets, portable camera, laptop cart) stays in
-- `resources`. A booking targets exactly one of `rooms` / `resources` (app-level invariant),
-- and a room booking may additionally pull in extra portable equipment via
-- `resource_booking_equipment`.
CREATE TABLE IF NOT EXISTS rooms (
  id           SERIAL       PRIMARY KEY,
  faculty_id   INTEGER      NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  name         VARCHAR(200) NOT NULL,
  room_type    VARCHAR(20)  NOT NULL DEFAULT 'classroom', -- classroom | lecture_hall | lab | office | defense_hall
  capacity     INTEGER,
  description  TEXT         NOT NULL DEFAULT '',
  is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_equipment (
  id        SERIAL       PRIMARY KEY,
  room_id   INTEGER      NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  name      VARCHAR(200) NOT NULL,
  quantity  INTEGER      NOT NULL DEFAULT 1,
  note      TEXT         NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS resources (
  id             SERIAL       PRIMARY KEY,
  faculty_id     INTEGER      NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  name           VARCHAR(200) NOT NULL,
  equipment_type VARCHAR(50)  NOT NULL DEFAULT '', -- free-text category, e.g. "VR", "camera", "AV"
  capacity       INTEGER,
  description    TEXT         NOT NULL DEFAULT '',
  is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resource_bookings (
  id                 SERIAL       PRIMARY KEY,
  room_id            INTEGER      REFERENCES rooms(id) ON DELETE CASCADE,
  resource_id        INTEGER      REFERENCES resources(id) ON DELETE CASCADE,
  booked_by_user_id  INTEGER,
  booked_by_role     VARCHAR(20)  NOT NULL, -- assistant | faculty_manager
  start_time         TIMESTAMPTZ  NOT NULL,
  end_time           TIMESTAMPTZ  NOT NULL,
  status             VARCHAR(20)  NOT NULL DEFAULT 'confirmed', -- pending | confirmed | rejected | cancelled
  booking_type       VARCHAR(20)  NOT NULL DEFAULT 'lecture', -- lecture | exercise | meeting | defense | other
  purpose            TEXT         NOT NULL DEFAULT '',
  candidate_name     VARCHAR(200),
  mentor_name        VARCHAR(200),
  thesis_title       VARCHAR(300),
  guest_name         VARCHAR(200),
  guest_email        VARCHAR(150),
  department_id      INTEGER,
  chair_id           INTEGER,
  study_program_id   INTEGER,
  contact_email      VARCHAR(150) NOT NULL DEFAULT '',
  created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  cancelled_at       TIMESTAMPTZ,
  decided_at         TIMESTAMPTZ,
  CONSTRAINT chk_rb_exactly_one_target CHECK (
    (room_id IS NOT NULL AND resource_id IS NULL) OR (room_id IS NULL AND resource_id IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS resource_booking_equipment (
  id          SERIAL  PRIMARY KEY,
  booking_id  INTEGER NOT NULL REFERENCES resource_bookings(id) ON DELETE CASCADE,
  resource_id INTEGER NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  quantity    INTEGER NOT NULL DEFAULT 1
);

-- ── timetable_versions / timetable_entries / timetable_entry_instructors /
--    timetable_change_requests / timetable_version_history ───────────────────────────────
-- Timetable (raspored nastave) feature: a weekly recurring class-schedule template, separate
-- from `sessions` (concrete per-occurrence attendance/QR events). `timetable_entries.start_time`/
-- `end_time` are TIME (not TIMESTAMPTZ) since they repeat weekly. Only one `published` version
-- may exist per (faculty_id, study_program_id, semester, academic_year) tuple at a time —
-- enforced at the service level (TimetableService.publishVersion), not a DB constraint.
CREATE TABLE IF NOT EXISTS timetable_versions (
  id                 SERIAL       PRIMARY KEY,
  faculty_id         INTEGER      NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  study_program_id   INTEGER      NOT NULL REFERENCES study_programs(id) ON DELETE CASCADE,
  semester           INTEGER      NOT NULL,
  academic_year      VARCHAR(9)   NOT NULL,
  status             VARCHAR(20)  NOT NULL DEFAULT 'draft', -- draft | published | archived
  label              VARCHAR(200) NOT NULL DEFAULT '',
  generated_at       TIMESTAMPTZ,
  published_at       TIMESTAMPTZ,
  created_by_user_id INTEGER,
  created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Structured student-group hierarchy: a session assigned to a parent group blocks all
-- descendant groups at that slot, and vice versa — enforced in the solver's candidate and
-- constraint generation, not by a DB constraint. Defined ahead of timetable_entries because
-- that table carries an optional FK to it.
CREATE TABLE IF NOT EXISTS student_groups (
  id               SERIAL       PRIMARY KEY,
  faculty_id       INTEGER      NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  study_program_id INTEGER      NOT NULL REFERENCES study_programs(id) ON DELETE CASCADE,
  name             VARCHAR(100) NOT NULL,
  parent_group_id  INTEGER      REFERENCES student_groups(id) ON DELETE SET NULL,
  student_count    INTEGER,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timetable_entries (
  id            SERIAL       PRIMARY KEY,
  version_id    INTEGER      NOT NULL REFERENCES timetable_versions(id) ON DELETE CASCADE,
  subject_id    INTEGER      NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  room_id       INTEGER      REFERENCES rooms(id) ON DELETE SET NULL,
  day_of_week   INTEGER      NOT NULL, -- 1 (Monday) - 7 (Sunday)
  start_time    TIME         NOT NULL,
  end_time      TIME         NOT NULL,
  session_type  VARCHAR(30)  NOT NULL DEFAULT 'lecture', -- lecture | exercise_computer | exercise_auditory | other
  group_label   VARCHAR(100) NOT NULL DEFAULT '',
  parity_week   VARCHAR(10)  NOT NULL DEFAULT 'all', -- all | odd | even
  note          TEXT         NOT NULL DEFAULT '',
  -- Locking: MILP-generated entries the faculty manager pins so regeneration never moves them.
  is_locked         BOOLEAN      NOT NULL DEFAULT FALSE,
  locked_by_user_id INTEGER,
  locked_at         TIMESTAMPTZ,
  -- Optional structured group link. Nullable, coexisting with the free-text group_label above
  -- for entries not yet migrated to a structured student_groups row.
  student_group_id  INTEGER      REFERENCES student_groups(id) ON DELETE SET NULL,
  -- Solver occurrence this entry came from; regeneration matches locks on this instead of
  -- re-deriving a key from the editable free-text group_label. Empty for hand-created entries.
  occurrence_key    VARCHAR(120) NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timetable_entry_instructors (
  id           SERIAL  PRIMARY KEY,
  entry_id     INTEGER NOT NULL REFERENCES timetable_entries(id) ON DELETE CASCADE,
  assistant_id INTEGER NOT NULL REFERENCES assistants(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS timetable_change_requests (
  id                     SERIAL       PRIMARY KEY,
  entry_id               INTEGER      NOT NULL REFERENCES timetable_entries(id) ON DELETE CASCADE,
  requested_by_user_id   INTEGER      NOT NULL,
  requested_by_role      VARCHAR(20)  NOT NULL DEFAULT 'assistant',
  change_type            VARCHAR(30)  NOT NULL, -- swap_instructor | change_room | change_time | cancel_entry | other
  proposed_instructor_id INTEGER      REFERENCES assistants(id) ON DELETE SET NULL,
  proposed_room_id       INTEGER      REFERENCES rooms(id) ON DELETE SET NULL,
  proposed_day_of_week   INTEGER,
  proposed_start_time    TIME,
  proposed_end_time      TIME,
  reason                 TEXT         NOT NULL DEFAULT '',
  status                 VARCHAR(20)  NOT NULL DEFAULT 'pending', -- pending | approved | rejected
  decided_by_user_id     INTEGER,
  decided_at             TIMESTAMPTZ,
  decision_note          TEXT         NOT NULL DEFAULT '',
  created_at             TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timetable_version_history (
  id                SERIAL      PRIMARY KEY,
  version_id        INTEGER     NOT NULL REFERENCES timetable_versions(id) ON DELETE CASCADE,
  changed_by_user_id INTEGER,
  change_summary    TEXT        NOT NULL DEFAULT '',
  snapshot_json     JSONB       NOT NULL DEFAULT '[]',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── teacher_availability / room_availability ───────────────────────────────────────────────
-- MILP timetable-generation support: per-teacher/per-room availability windows the solver
-- prunes candidates against before ever building the model. (The student-group hierarchy that
-- completes this set is defined above, ahead of timetable_entries, which references it.)
CREATE TABLE IF NOT EXISTS teacher_availability (
  id            SERIAL      PRIMARY KEY,
  assistant_id  INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  day_of_week   INTEGER     NOT NULL, -- 1 (Monday) - 7 (Sunday)
  start_time    TIME        NOT NULL,
  end_time      TIME        NOT NULL,
  kind          VARCHAR(20) NOT NULL DEFAULT 'unavailable', -- unavailable | preferred | avoid
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_availability (
  id          SERIAL      PRIMARY KEY,
  room_id     INTEGER     NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  day_of_week INTEGER     NOT NULL, -- 1 (Monday) - 7 (Sunday)
  start_time  TIME        NOT NULL,
  end_time    TIME        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Matches the feed ordering exactly (pinned_at DESC NULLS LAST, "createdAt" DESC) so pinning
-- doesn't degrade the paged per-subject query into a full sort.
CREATE INDEX IF NOT EXISTS idx_posts_subject_pinned
  ON posts (subject_id, pinned_at DESC NULLS LAST, "createdAt" DESC);

-- Reusable post skeletons per assistant (#82). Distinct from content_drafts, which autosaves one
-- in-progress edit of a specific post; a template is a named starting point applied to many posts.
-- `content` stores the same rich-text JSON as posts.content, so applying one is a plain copy.
CREATE TABLE IF NOT EXISTS post_templates (
  id           SERIAL       PRIMARY KEY,
  assistant_id INTEGER      NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  name         VARCHAR(200) NOT NULL,
  title        VARCHAR(300) NOT NULL DEFAULT '',
  content      TEXT         NOT NULL,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_post_templates_assistant ON post_templates (assistant_id, name);


-- ── decks feature (Tapiz Slides) ──────────────────────────────
-- Same shape as the documents feature (subject root + at most one folder level, lease-guarded
-- edits, folder-inheriting shares), but the body is a slide deck instead of a Tiptap document.
-- `slides` holds the whole deck structure; image elements carry a storage-service file id, never
-- bytes, so this column stays small enough to rewrite on every autosave.
CREATE TABLE IF NOT EXISTS deck_folders (
  id           SERIAL       PRIMARY KEY,
  subject_id   INTEGER      NOT NULL REFERENCES subjects(id)     ON DELETE CASCADE,
  parent_id    INTEGER      NULL     REFERENCES deck_folders(id) ON DELETE CASCADE,
  name         VARCHAR(200) NOT NULL,
  assistant_id INTEGER      NOT NULL REFERENCES assistants(id)   ON DELETE CASCADE,
  sort_order   INTEGER      NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS decks (
  id                      SERIAL       PRIMARY KEY,
  title                   VARCHAR(300) NOT NULL,
  subject_id              INTEGER      NOT NULL REFERENCES subjects(id)     ON DELETE CASCADE,
  folder_id               INTEGER      NULL     REFERENCES deck_folders(id) ON DELETE SET NULL,
  owner_assistant_id      INTEGER      NOT NULL REFERENCES assistants(id)   ON DELETE CASCADE,
  slides                  JSONB        NOT NULL DEFAULT '{"version":1,"slides":[]}'::jsonb,
  deck_config             JSONB        NOT NULL DEFAULT '{}'::jsonb,
  sort_order              INTEGER      NOT NULL DEFAULT 0,
  editing_session_id      UUID         NULL,
  editing_by_assistant_id INTEGER      NULL     REFERENCES assistants(id)   ON DELETE SET NULL,
  editing_expires_at      TIMESTAMPTZ  NULL,
  -- Owner-controlled freeze, distinct from the editing_* lease above: the lease is short-lived
  -- race protection that auto-expires, while this is a durable decision that no one may change
  -- the content until the owner unlocks it. Only the owner sets or clears it; a share with edit
  -- permission is refused every content mutation while locked_at is set.
  locked_at               TIMESTAMPTZ  NULL,
  locked_by_assistant_id  INTEGER      NULL     REFERENCES assistants(id)   ON DELETE SET NULL,
  created_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Exactly one of (deck_id, folder_id) is set; folder share inherits to its decks.
CREATE TABLE IF NOT EXISTS deck_shares (
  id           SERIAL      PRIMARY KEY,
  deck_id      INTEGER     NULL REFERENCES decks(id)          ON DELETE CASCADE,
  folder_id    INTEGER     NULL REFERENCES deck_folders(id)   ON DELETE CASCADE,
  assistant_id INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  permission   VARCHAR(8)  NOT NULL,
  shared_by    INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT deck_shares_target_check CHECK ((deck_id IS NOT NULL) <> (folder_id IS NOT NULL))
);

-- ── data-quality remediation ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS data_quality_remediation_runs (
  id SERIAL PRIMARY KEY,
  university_id INTEGER REFERENCES universities(id) ON DELETE CASCADE,
  faculty_id INTEGER REFERENCES faculties(id) ON DELETE CASCADE,
  created_by INTEGER NOT NULL,
  approved_by INTEGER,
  action_code VARCHAR(80) NOT NULL,
  rule_version VARCHAR(32) NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'approved', 'applying', 'completed', 'partial_failed', 'failed', 'rolled_back')),
  item_count INTEGER NOT NULL DEFAULT 0,
  success_count INTEGER NOT NULL DEFAULT 0,
  failure_count INTEGER NOT NULL DEFAULT 0,
  idempotency_key VARCHAR(128) NOT NULL,
  request_hash VARCHAR(64) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  lease_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  error_code VARCHAR(80),
  CONSTRAINT data_quality_remediation_runs_one_scope
    CHECK ((university_id IS NULL) <> (faculty_id IS NULL))
);

CREATE TABLE IF NOT EXISTS data_quality_remediation_items (
  id SERIAL PRIMARY KEY,
  run_id INTEGER NOT NULL REFERENCES data_quality_remediation_runs(id) ON DELETE CASCADE,
  exception_id INTEGER NOT NULL REFERENCES data_quality_exceptions(id) ON DELETE RESTRICT,
  action_code VARCHAR(80) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'preview'
    CHECK (status IN ('preview', 'applied', 'failed', 'rolled_back', 'skipped')),
  before_snapshot JSONB NOT NULL,
  after_snapshot JSONB NOT NULL,
  precondition_hash VARCHAR(64) NOT NULL,
  applied_at TIMESTAMPTZ,
  rolled_back_at TIMESTAMPTZ,
  error_code VARCHAR(80),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_dq_remediation_items_run_exception UNIQUE (run_id, exception_id)
);

-- ── API usage and soft quotas ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS api_usage_hourly (
  id BIGSERIAL PRIMARY KEY,
  api_key_id INTEGER NOT NULL REFERENCES api_keys(id) ON DELETE CASCADE,
  university_id INTEGER REFERENCES universities(id) ON DELETE SET NULL,
  faculty_id INTEGER REFERENCES faculties(id) ON DELETE SET NULL,
  bucket_start TIMESTAMPTZ NOT NULL,
  operation_id VARCHAR(120) NOT NULL,
  status_class VARCHAR(3) NOT NULL CHECK (status_class IN ('2xx', '3xx', '4xx', '5xx')),
  request_count BIGINT NOT NULL CHECK (request_count >= 0),
  latency_sum_ms BIGINT NOT NULL CHECK (latency_sum_ms >= 0),
  latency_max_ms INTEGER NOT NULL CHECK (latency_max_ms >= 0),
  flushed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_api_usage_hourly_bucket
    UNIQUE (bucket_start, api_key_id, operation_id, status_class)
);

CREATE TABLE IF NOT EXISTS api_usage_quotas (
  id SERIAL PRIMARY KEY,
  api_key_id INTEGER NOT NULL UNIQUE REFERENCES api_keys(id) ON DELETE CASCADE,
  monthly_request_budget BIGINT NOT NULL CHECK (monthly_request_budget > 0),
  warning_thresholds SMALLINT[] NOT NULL DEFAULT ARRAY[75, 90, 100],
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_by INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_api_usage_quota_thresholds CHECK (
    cardinality(warning_thresholds) > 0
    AND warning_thresholds <@ ARRAY[50, 75, 80, 90, 95, 100]::SMALLINT[]
  )
);

CREATE TABLE IF NOT EXISTS api_usage_alerts (
  id BIGSERIAL PRIMARY KEY,
  api_key_id INTEGER NOT NULL REFERENCES api_keys(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  threshold SMALLINT NOT NULL CHECK (threshold BETWEEN 1 AND 100),
  observed_requests BIGINT NOT NULL CHECK (observed_requests >= 0),
  budget BIGINT NOT NULL CHECK (budget > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  acknowledged_at TIMESTAMPTZ,
  acknowledged_by INTEGER,
  CONSTRAINT uq_api_usage_alert_period UNIQUE (api_key_id, period_start, threshold)
);

-- ── webhooks and transactional outbox ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS webhook_endpoints (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  url TEXT NOT NULL,
  university_id INTEGER REFERENCES universities(id) ON DELETE CASCADE,
  faculty_id INTEGER REFERENCES faculties(id) ON DELETE CASCADE,
  secret_ciphertext TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT webhook_endpoints_one_scope
    CHECK ((university_id IS NULL) <> (faculty_id IS NULL))
);

CREATE TABLE IF NOT EXISTS webhook_subscriptions (
  id SERIAL PRIMARY KEY,
  endpoint_id INTEGER NOT NULL REFERENCES webhook_endpoints(id) ON DELETE CASCADE,
  event_type VARCHAR(120) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_webhook_subscriptions_endpoint_event UNIQUE (endpoint_id, event_type)
);

CREATE TABLE IF NOT EXISTS outbox_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id UUID NOT NULL DEFAULT gen_random_uuid(),
  event_type VARCHAR(120) NOT NULL,
  aggregate_type VARCHAR(80) NOT NULL,
  aggregate_id VARCHAR(120),
  university_id INTEGER REFERENCES universities(id) ON DELETE CASCADE,
  faculty_id INTEGER REFERENCES faculties(id) ON DELETE CASCADE,
  payload JSONB NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_outbox_events_event_id UNIQUE (event_id)
);

CREATE TABLE IF NOT EXISTS webhook_deliveries (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  outbox_event_id BIGINT NOT NULL REFERENCES outbox_events(id) ON DELETE CASCADE,
  endpoint_id INTEGER NOT NULL REFERENCES webhook_endpoints(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  attempt_count INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_until TIMESTAMPTZ,
  last_status_code INTEGER,
  last_error VARCHAR(500),
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_webhook_deliveries_event_endpoint UNIQUE (outbox_event_id, endpoint_id),
  CONSTRAINT webhook_deliveries_status_check
    CHECK (status IN ('pending', 'in_flight', 'succeeded', 'failed', 'dead_letter'))
);

-- ── SIS/ERP synchronization ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sis_connectors (
  id SERIAL PRIMARY KEY,
  faculty_id INTEGER NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  provider VARCHAR(24) NOT NULL CHECK (provider IN ('csv', 'generic_rest')),
  base_url TEXT,
  endpoint_path VARCHAR(200) NOT NULL DEFAULT '/students',
  field_mapping JSONB NOT NULL DEFAULT '{}'::jsonb,
  schedule VARCHAR(80),
  credentials_ciphertext TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  cursor TEXT,
  last_test_at TIMESTAMPTZ,
  last_run_at TIMESTAMPTZ,
  last_error TEXT,
  created_by INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sis_entity_mappings (
  id SERIAL PRIMARY KEY,
  connector_id INTEGER NOT NULL REFERENCES sis_connectors(id) ON DELETE CASCADE,
  entity_type VARCHAR(16) NOT NULL CHECK (entity_type IN ('student', 'subject')),
  external_id VARCHAR(255) NOT NULL,
  local_id INTEGER NOT NULL,
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (connector_id, entity_type, external_id)
);

CREATE TABLE IF NOT EXISTS sis_sync_runs (
  id SERIAL PRIMARY KEY,
  connector_id INTEGER NOT NULL REFERENCES sis_connectors(id) ON DELETE CASCADE,
  triggered_by INTEGER,
  mode VARCHAR(12) NOT NULL CHECK (mode IN ('preview', 'apply')),
  status VARCHAR(16) NOT NULL CHECK (status IN ('queued', 'running', 'completed', 'partial', 'failed')),
  cursor_before TEXT,
  cursor_after TEXT,
  counts JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sis_sync_items (
  id SERIAL PRIMARY KEY,
  run_id INTEGER NOT NULL REFERENCES sis_sync_runs(id) ON DELETE CASCADE,
  entity_type VARCHAR(16) NOT NULL CHECK (entity_type IN ('student', 'enrollment')),
  external_id VARCHAR(255) NOT NULL,
  action VARCHAR(16) NOT NULL CHECK (action IN ('create', 'update', 'enroll', 'skip', 'conflict', 'error')),
  local_id INTEGER,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sis_sync_conflicts (
  id SERIAL PRIMARY KEY,
  connector_id INTEGER NOT NULL REFERENCES sis_connectors(id) ON DELETE CASCADE,
  run_id INTEGER REFERENCES sis_sync_runs(id) ON DELETE SET NULL,
  entity_type VARCHAR(16) NOT NULL CHECK (entity_type IN ('student', 'enrollment')),
  external_id VARCHAR(255) NOT NULL,
  local_id INTEGER,
  reason VARCHAR(80) NOT NULL,
  incoming JSONB NOT NULL DEFAULT '{}'::jsonb,
  current JSONB,
  status VARCHAR(16) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'ignored')),
  resolved_by INTEGER,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── course design workspace ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS course_designs (
  subject_id INTEGER PRIMARY KEY REFERENCES subjects(id) ON DELETE CASCADE,
  published_plan JSONB NOT NULL
    DEFAULT '{"prerequisites":[],"estimates":[],"scheduleChanges":[]}'::jsonb,
  draft_plan JSONB,
  draft_base_version INTEGER,
  version INTEGER NOT NULL DEFAULT 1,
  draft_assistant_id INTEGER REFERENCES assistants(id) ON DELETE SET NULL,
  draft_updated_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ck_course_designs_version_positive CHECK (version > 0),
  CONSTRAINT ck_course_designs_draft_version_pair CHECK (
    (draft_plan IS NULL AND draft_base_version IS NULL AND draft_assistant_id IS NULL AND draft_updated_at IS NULL)
    OR
    (draft_plan IS NOT NULL AND draft_base_version IS NOT NULL AND draft_assistant_id IS NOT NULL AND draft_updated_at IS NOT NULL)
  )
);
