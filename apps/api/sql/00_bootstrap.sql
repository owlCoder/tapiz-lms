-- ============================================================================
-- 00_bootstrap.sql — complete Tapiz LMS schema, from zero to ready
--
-- One-shot provisioning for a brand-new database. Supersedes running
-- 01_create.sql + 02_indexes.sql + 03_pg_cron.sql in sequence, and folds in
-- every migration under sql/migrations/ that had already been merged back into
-- those base files.
--
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f sql/00_bootstrap.sql
--
-- Sections, in dependency order:
--   1. Tables + constraints          (from 01_create.sql)
--   2. Indexes                       (from 02_indexes.sql)
--   3. Storage / autovacuum tuning   (from 2026-07-27_autosave_bloat_tuning.sql)
--   4. pg_cron retention jobs        (from 03_pg_cron.sql)
--
-- Scope note: this file includes timetable/resource booking, API operations,
-- webhook/SIS centers and the course-design workspace. Production is still patched
-- only through sql/migrations; never run this bootstrap against an existing database.
--
-- The per-migration files under sql/migrations/ are kept for the historical record
-- and for patching databases that already exist. A fresh database needs only this
-- file.
--
-- Idempotent throughout: every CREATE uses IF NOT EXISTS, enum types are wrapped in
-- an exception-guarded DO block, and deferred foreign keys drop before they add.
-- Verified by building an empty database and then re-running the whole file over it.
-- ============================================================================

BEGIN;

-- ============================================================================
-- SECTION 1 — TABLES, TYPES AND CONSTRAINTS
-- Source: 01_create.sql (CREATE TABLE / CREATE TYPE / deferred FKs made
-- idempotent so this file can be re-run safely).
-- ============================================================================


-- ── universities ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS universities (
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
CREATE TABLE IF NOT EXISTS faculties (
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
CREATE TABLE IF NOT EXISTS departments (
  id           SERIAL  PRIMARY KEY,
  faculty_id   INTEGER NOT NULL REFERENCES faculties(id),
  name         TEXT    NOT NULL,
  short_name   TEXT,
  is_active    BOOLEAN DEFAULT TRUE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ── chairs ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chairs (
  id             SERIAL  PRIMARY KEY,
  department_id  INTEGER NOT NULL REFERENCES departments(id),
  name           TEXT    NOT NULL,
  short_name     TEXT,
  is_active      BOOLEAN DEFAULT TRUE,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── study_programs ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS study_programs (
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
CREATE TABLE IF NOT EXISTS super_admins (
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
CREATE TABLE IF NOT EXISTS licenses (
  id                    SERIAL        PRIMARY KEY,
  key                   VARCHAR(32)   NOT NULL UNIQUE,
  plan                  VARCHAR(32)   NOT NULL CHECK (plan IN ('starter','pro','institution')),
  status                VARCHAR(24)   NOT NULL DEFAULT 'unused' CHECK (status IN ('unused','active','revoked','expired','deactivated')),
  max_subjects          INTEGER,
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

ALTER TABLE universities DROP CONSTRAINT IF EXISTS universities_license_id_fkey;
ALTER TABLE universities
  ADD CONSTRAINT universities_license_id_fkey
  FOREIGN KEY (license_id) REFERENCES licenses(id) ON DELETE SET NULL;

ALTER TABLE faculties DROP CONSTRAINT IF EXISTS faculties_license_id_fkey;
ALTER TABLE faculties
  ADD CONSTRAINT faculties_license_id_fkey
  FOREIGN KEY (license_id) REFERENCES licenses(id) ON DELETE SET NULL;

-- ── faculty_managers ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS faculty_managers (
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
CREATE TABLE IF NOT EXISTS assistants (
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
CREATE TABLE IF NOT EXISTS subjects (
  id                    SERIAL        PRIMARY KEY,
  name                  VARCHAR(200)  NOT NULL,
  code                  VARCHAR(20)   NOT NULL,
  academic_year         VARCHAR(9)    NOT NULL DEFAULT '',
  "absenceThreshold"    INTEGER       NOT NULL DEFAULT 5,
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
CREATE TABLE IF NOT EXISTS subject_assistants (
  id            SERIAL       PRIMARY KEY,
  subject_id    INTEGER      NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id  INTEGER      NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "assignedAt"  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, assistant_id)
);

-- ── students ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS students (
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
CREATE TABLE IF NOT EXISTS sessions (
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
CREATE TABLE IF NOT EXISTS attendances (
  id            SERIAL       PRIMARY KEY,
  student_id    INTEGER      NOT NULL REFERENCES students(id),
  session_id    INTEGER      NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  "recordedAt"  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, session_id)
);

-- ── student_subjects ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS student_subjects (
  id           SERIAL       PRIMARY KEY,
  student_id   INTEGER      NOT NULL REFERENCES students(id),
  subject_id   INTEGER      NOT NULL REFERENCES subjects(id),
  "enrolledAt" TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject_id)
);

-- ── notifications (broadcast model) ──────────────────────────
-- One row per send action. Recipients determined by enrollment or target_student_id.
CREATE TABLE IF NOT EXISTS notifications (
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
CREATE TABLE IF NOT EXISTS notification_reads (
  notification_id  INTEGER      NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  student_id       INTEGER      NOT NULL REFERENCES students(id)      ON DELETE CASCADE,
  "readAt"         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  PRIMARY KEY (notification_id, student_id)
);

-- ── score_sheets ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS score_sheets (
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
CREATE TABLE IF NOT EXISTS score_columns (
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
CREATE TABLE IF NOT EXISTS score_rows (
  id                    SERIAL       PRIMARY KEY,
  position              INTEGER      NOT NULL DEFAULT 0,
  "studentId"           INTEGER,
  "studentName"         VARCHAR(150),
  "indexNumber"         VARCHAR(30),
  "transferredFromYear" VARCHAR(20),
  sheet_id              INTEGER      NOT NULL REFERENCES score_sheets(id) ON DELETE CASCADE
);

-- ── score_cells ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS score_cells (
  id         SERIAL       PRIMARY KEY,
  value      VARCHAR(500),
  row_id     INTEGER      NOT NULL REFERENCES score_rows(id)    ON DELETE CASCADE,
  column_id  INTEGER      NOT NULL REFERENCES score_columns(id) ON DELETE CASCADE,
  UNIQUE (row_id, column_id)
);

-- ── sheet_versions ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sheet_versions (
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
CREATE TABLE IF NOT EXISTS forms (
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
CREATE TABLE IF NOT EXISTS form_shares (
  id           SERIAL      PRIMARY KEY,
  form_id      INTEGER     NOT NULL REFERENCES forms(id)      ON DELETE CASCADE,
  assistant_id INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  permission   VARCHAR(8)  NOT NULL,
  shared_by    INTEGER     NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── form_questions ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS form_questions (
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
CREATE TABLE IF NOT EXISTS form_responses (
  id            SERIAL       PRIMARY KEY,
  form_id       INTEGER      NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  -- Set for authenticated student submits (Google-Forms style); NULL for anonymous public-token submits.
  student_id    INTEGER      REFERENCES students(id) ON DELETE SET NULL,
  answers       JSONB        NOT NULL DEFAULT '{}',
  "submittedAt" TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  ip            VARCHAR(45)
);

-- ── posts ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS posts (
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

CREATE TABLE IF NOT EXISTS post_attachments (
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
CREATE TABLE IF NOT EXISTS poll_options (
  id         SERIAL       PRIMARY KEY,
  post_id    INTEGER      NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  label      VARCHAR(200) NOT NULL,
  position   SMALLINT     NOT NULL DEFAULT 0,
  vote_count INTEGER      NOT NULL DEFAULT 0
);

-- One row per student per post — composite PK is the only guard against double-voting.
-- A re-vote UPDATEs this row in place; no history of past votes is kept.
CREATE TABLE IF NOT EXISTS poll_votes (
  post_id    INTEGER     NOT NULL REFERENCES posts(id)        ON DELETE CASCADE,
  student_id INTEGER     NOT NULL REFERENCES students(id)     ON DELETE CASCADE,
  option_id  INTEGER     NOT NULL REFERENCES poll_options(id)  ON DELETE CASCADE,
  voted_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, student_id)
);

-- ── materials ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS materials (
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

CREATE TABLE IF NOT EXISTS material_attachments (
  id           SERIAL        PRIMARY KEY,
  material_id  INTEGER       NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  "fileId"     VARCHAR(512)  NOT NULL,
  "fileName"   VARCHAR(300)  NOT NULL,
  "mimeType"   VARCHAR(127)  NOT NULL DEFAULT 'application/octet-stream',
  size         INTEGER       NOT NULL DEFAULT 0,
  "uploadedAt" TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── question_banks ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS question_banks (
  id           SERIAL        PRIMARY KEY,
  name         VARCHAR(200)  NOT NULL,
  subject_id   INTEGER       NOT NULL REFERENCES subjects(id)   ON DELETE CASCADE,
  assistant_id INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "createdAt"  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── question_bank_subjects ───────────────────────────────────
CREATE TABLE IF NOT EXISTS question_bank_subjects (
  id                      SERIAL       PRIMARY KEY,
  bank_id                 INTEGER      NOT NULL REFERENCES question_banks(id) ON DELETE CASCADE,
  subject_id              INTEGER      NOT NULL REFERENCES subjects(id)       ON DELETE CASCADE,
  linked_by_assistant_id  INTEGER      REFERENCES assistants(id)              ON DELETE SET NULL,
  "linkedAt"              TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ── questions ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS questions (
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
CREATE TABLE IF NOT EXISTS question_options (
  id          SERIAL        PRIMARY KEY,
  question_id INTEGER       NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  text        VARCHAR(500)  NOT NULL,
  is_correct  BOOLEAN       NOT NULL DEFAULT FALSE,
  position    INTEGER       NOT NULL DEFAULT 0
);

-- ── quizzes ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quizzes (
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
CREATE TABLE IF NOT EXISTS quiz_questions (
  id          SERIAL  PRIMARY KEY,
  quiz_id     INTEGER NOT NULL REFERENCES quizzes(id)   ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  position    INTEGER NOT NULL DEFAULT 0,
  UNIQUE (quiz_id, question_id)
);

-- ── quiz_attempts ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quiz_attempts (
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
CREATE UNIQUE INDEX IF NOT EXISTS uq_quiz_attempt_active
  ON quiz_attempts (quiz_id, student_id)
  WHERE "submittedAt" IS NULL;

-- ── attempt_answers ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS attempt_answers (
  id                SERIAL  PRIMARY KEY,
  attempt_id        INTEGER NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  question_id       INTEGER NOT NULL REFERENCES questions(id)     ON DELETE CASCADE,
  "selectedOptions" JSONB   NOT NULL DEFAULT '[]',
  UNIQUE (attempt_id, question_id)
);

-- ── practical_activities ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS practical_activities (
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
CREATE TABLE IF NOT EXISTS activity_attachments (
  id           SERIAL        PRIMARY KEY,
  activity_id  INTEGER       NOT NULL REFERENCES practical_activities(id) ON DELETE CASCADE,
  "fileId"     VARCHAR(512)  NOT NULL,
  "fileName"   VARCHAR(300)  NOT NULL,
  "mimeType"   VARCHAR(127)  NOT NULL DEFAULT 'application/octet-stream',
  size         INTEGER       NOT NULL DEFAULT 0,
  "uploadedAt" TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── activity_submissions ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS activity_submissions (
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
CREATE TABLE IF NOT EXISTS submission_files (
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
CREATE TABLE IF NOT EXISTS assistant_todos (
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
CREATE TABLE IF NOT EXISTS question_tags (
  id       SERIAL       PRIMARY KEY,
  bank_id  INTEGER      NOT NULL REFERENCES question_banks(id) ON DELETE CASCADE,
  name     VARCHAR(50)  NOT NULL,
  color    VARCHAR(7)   NOT NULL DEFAULT '#6366f1',
  UNIQUE(bank_id, name)
);

CREATE TABLE IF NOT EXISTS question_tag_assignments (
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  tag_id      INTEGER NOT NULL REFERENCES question_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, tag_id)
);

-- ── material_public_tokens ────────────────────────────────────
CREATE TABLE IF NOT EXISTS material_public_tokens (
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

CREATE TABLE IF NOT EXISTS news_posts (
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
DO $$ BEGIN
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
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS audit_logs (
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
CREATE TABLE IF NOT EXISTS content_drafts (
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
CREATE UNIQUE INDEX IF NOT EXISTS uq_content_drafts_entity_non_null
  ON content_drafts(entity_type, entity_id, assistant_id)
  WHERE entity_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_content_drafts_entity_null
  ON content_drafts(entity_type, assistant_id)
  WHERE entity_id IS NULL;

-- ── office_hours_slots ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS office_hours_slots (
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

CREATE TABLE IF NOT EXISTS office_hours_bookings (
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
DO $$ BEGIN
  CREATE TYPE activity_log_entity AS ENUM (
  'post', 'material', 'quiz', 'form', 'session', 'scoresheet', 'practical'
);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE activity_log_action AS ENUM (
  'created', 'updated', 'deleted', 'published', 'unpublished',
  'locked', 'graded', 'submitted'
);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS activity_logs (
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
CREATE TABLE IF NOT EXISTS document_folders (
  id           SERIAL       PRIMARY KEY,
  subject_id   INTEGER      NOT NULL REFERENCES subjects(id)         ON DELETE CASCADE,
  parent_id    INTEGER      NULL     REFERENCES document_folders(id) ON DELETE CASCADE,
  name         VARCHAR(200) NOT NULL,
  assistant_id INTEGER      NOT NULL REFERENCES assistants(id)       ON DELETE CASCADE,
  sort_order   INTEGER      NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS documents (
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
CREATE TABLE IF NOT EXISTS document_shares (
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
CREATE TABLE IF NOT EXISTS plan_definitions (
  id           SERIAL       PRIMARY KEY,
  name         VARCHAR(32)  NOT NULL,
  label        VARCHAR(64)  NOT NULL,
  features     JSONB        NOT NULL DEFAULT '[]',
  max_subjects INTEGER,
  sort_order   INTEGER      NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ── exam registration ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS exam_terms (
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
CREATE INDEX IF NOT EXISTS idx_exam_terms_subject ON exam_terms (subject_id, exam_at);

CREATE TABLE IF NOT EXISTS exam_registrations (
  id                SERIAL      PRIMARY KEY,
  exam_term_id      INTEGER     NOT NULL REFERENCES exam_terms(id) ON DELETE CASCADE,
  student_id        INTEGER     NOT NULL REFERENCES students(id)   ON DELETE CASCADE,
  registered_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  assigned_slot_at  TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_exam_registrations_term_student ON exam_registrations (exam_term_id, student_id);
CREATE INDEX IF NOT EXISTS idx_exam_registrations_student ON exam_registrations (student_id);

-- Optional per-term registration gates: every condition must hold on the student's
-- computed scoresheet value (AND-combined, numeric only). No conditions = open term.
CREATE TABLE IF NOT EXISTS exam_eligibility_conditions (
  id              SERIAL           PRIMARY KEY,
  exam_term_id    INTEGER          NOT NULL REFERENCES exam_terms(id)    ON DELETE CASCADE,
  sheet_id        INTEGER          NOT NULL REFERENCES score_sheets(id)  ON DELETE CASCADE,
  column_id       INTEGER          NOT NULL REFERENCES score_columns(id) ON DELETE CASCADE,
  operator        VARCHAR(2)       NOT NULL,
  threshold_value DOUBLE PRECISION NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_exam_eligibility_term ON exam_eligibility_conditions(exam_term_id);

-- Flat seat list per term: seat_number runs 1..max_seats, one row per registered student.
-- Regenerated wholesale on each "generate seating chart" call — no separate room/layout entity.
CREATE TABLE IF NOT EXISTS exam_seat_assignments (
  id            SERIAL      PRIMARY KEY,
  exam_term_id  INTEGER     NOT NULL REFERENCES exam_terms(id) ON DELETE CASCADE,
  student_id    INTEGER     NOT NULL REFERENCES students(id)   ON DELETE CASCADE,
  seat_number   INTEGER     NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_exam_seats_term_student ON exam_seat_assignments (exam_term_id, student_id);
CREATE INDEX IF NOT EXISTS idx_exam_seats_term ON exam_seat_assignments (exam_term_id);

-- ── flashcard study sets (student-owned) ────────────────────────
CREATE TABLE IF NOT EXISTS flashcard_sets (
  id         SERIAL       PRIMARY KEY,
  name       VARCHAR(200) NOT NULL,
  subject_id INTEGER      NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  student_id INTEGER      NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_flashcard_sets_subject ON flashcard_sets (subject_id);
CREATE INDEX IF NOT EXISTS idx_flashcard_sets_student ON flashcard_sets (student_id);

CREATE TABLE IF NOT EXISTS flashcards (
  id         SERIAL      PRIMARY KEY,
  set_id     INTEGER     NOT NULL REFERENCES flashcard_sets(id) ON DELETE CASCADE,
  question   TEXT        NOT NULL,
  answer     TEXT        NOT NULL,
  position   INTEGER     NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_flashcards_set ON flashcards (set_id);

-- Public share link (read-only) — same opaque-token pattern as material_public_tokens.
CREATE TABLE IF NOT EXISTS flashcard_set_public_tokens (
  id         SERIAL      PRIMARY KEY,
  token      UUID        NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  set_id     INTEGER     NOT NULL REFERENCES flashcard_sets(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_flashcard_set_tokens_set ON flashcard_set_public_tokens (set_id);

-- ── team projects ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS project_teams (
  id         SERIAL       PRIMARY KEY,
  subject_id INTEGER      NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  name       VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_project_teams_subject ON project_teams (subject_id);

CREATE TABLE IF NOT EXISTS project_team_members (
  id         SERIAL      PRIMARY KEY,
  team_id    INTEGER     NOT NULL REFERENCES project_teams(id) ON DELETE CASCADE,
  -- Denormalized subject_id so "one team per student per subject" is a DB constraint.
  subject_id INTEGER     NOT NULL REFERENCES subjects(id)      ON DELETE CASCADE,
  student_id INTEGER     NOT NULL REFERENCES students(id)      ON DELETE CASCADE,
  joined_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_project_team_members_subject_student ON project_team_members (subject_id, student_id);
CREATE INDEX IF NOT EXISTS idx_project_team_members_team ON project_team_members (team_id);
CREATE INDEX IF NOT EXISTS idx_project_team_members_student ON project_team_members (student_id);

-- ── weekly syllabus plan ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS syllabus_weeks (
  id           SERIAL       PRIMARY KEY,
  subject_id   INTEGER      NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  week_number  INTEGER      NOT NULL,
  title        VARCHAR(200) NOT NULL,
  description  TEXT         NOT NULL DEFAULT '',
  material_ids JSONB        NOT NULL DEFAULT '[]',
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_syllabus_weeks_subject_week ON syllabus_weeks (subject_id, week_number);
CREATE INDEX IF NOT EXISTS idx_syllabus_weeks_subject ON syllabus_weeks (subject_id);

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

-- ── billing schema ────────────────────────────────────────────
-- The financial domain is isolated in its own `billing` schema rather than sharing
-- `public` with student data. Money is always stored in minor units (para; 100 para
-- = 1 RSD) as BIGINT — never a float.
--
-- These three tables were originally created through Drizzle push rather than raw
-- SQL, so 01_create.sql only ever carried the constraint fix below and assumed the
-- tables already existed. That made the old 01+02 sequence unable to provision an
-- empty database: it failed with `schema "billing" does not exist`. The DDL is
-- reproduced here from Infrastructure/db/schema/billing.schema.ts so this file can
-- genuinely build from zero.
CREATE SCHEMA IF NOT EXISTS billing;

CREATE TABLE IF NOT EXISTS billing.invoices (
  id                     SERIAL       PRIMARY KEY,
  -- Official gap-free sequential number (e.g. "2026-000017"). NULL while draft —
  -- assigned only on issue (see InvoiceNumberingService).
  number                 VARCHAR(32),
  status                 VARCHAR(16)  NOT NULL DEFAULT 'draft',
  -- NULL until paid: the licence is created and activated on markPaid (may be
  -- pre-filled when renewing an existing licence).
  license_id             INTEGER               REFERENCES licenses(id) ON DELETE SET NULL,
  bound_type             VARCHAR(24),
  bound_id               INTEGER,
  plan                   VARCHAR(32),
  duration_days          INTEGER,

  -- Buyer snapshot, immutable: an invoice is a legal document.
  buyer_name             TEXT,
  buyer_legal_name       TEXT,
  buyer_address          TEXT,
  buyer_city             TEXT,
  buyer_country          TEXT                  DEFAULT 'Serbia',
  buyer_pib              VARCHAR(16),
  buyer_vat_id           VARCHAR(24),
  buyer_registration_no  VARCHAR(32),
  buyer_email            TEXT,

  -- Seller snapshot, taken from env/config at issue time.
  seller_snapshot        JSONB,

  -- Money, in minor units.
  currency               VARCHAR(3)   NOT NULL DEFAULT 'RSD',
  subtotal_minor         BIGINT       NOT NULL DEFAULT 0,
  vat_rate_bps           INTEGER      NOT NULL DEFAULT 2000,  -- 2000 bps = 20.00%
  vat_minor              BIGINT       NOT NULL DEFAULT 0,
  total_minor            BIGINT       NOT NULL DEFAULT 0,

  -- Dates, NULL while draft.
  issue_date             DATE,
  supply_date            DATE,
  due_date               DATE,

  pdf_storage_key        TEXT,
  paid_at                TIMESTAMPTZ,
  payment_ref            TEXT,

  void_reason            TEXT,
  voided_at              TIMESTAMPTZ,
  -- Credit note: reverses the original and shares the same number sequence.
  credit_note_of_id      INTEGER               REFERENCES billing.invoices(id) ON DELETE SET NULL,

  notes                  TEXT,
  issued_by              INTEGER               REFERENCES super_admins(id) ON DELETE SET NULL,
  created_at             TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS billing.invoice_lines (
  id                   SERIAL   PRIMARY KEY,
  invoice_id           INTEGER  NOT NULL REFERENCES billing.invoices(id) ON DELETE CASCADE,
  description          TEXT     NOT NULL,
  quantity             INTEGER  NOT NULL DEFAULT 1,
  unit_price_minor     BIGINT   NOT NULL,
  line_subtotal_minor  BIGINT   NOT NULL,
  vat_rate_bps         INTEGER  NOT NULL DEFAULT 2000,
  line_vat_minor       BIGINT   NOT NULL,
  line_total_minor     BIGINT   NOT NULL,
  sort_order           INTEGER  NOT NULL DEFAULT 0
);

-- Per-year counter for gap-free, concurrency-safe numbering (the upsert lock serialises).
CREATE TABLE IF NOT EXISTS billing.invoice_number_seq (
  year      INTEGER  PRIMARY KEY,
  last_seq  INTEGER  NOT NULL DEFAULT 0
);

-- Gap-free: the number is unique when present (drafts have none).
CREATE UNIQUE INDEX IF NOT EXISTS invoices_number_unique
  ON billing.invoices (number) WHERE number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_invoices_status  ON billing.invoices (status);
CREATE INDEX IF NOT EXISTS idx_invoices_license ON billing.invoices (license_id);
CREATE INDEX IF NOT EXISTS idx_invoices_bound   ON billing.invoices (bound_type, bound_id);
CREATE INDEX IF NOT EXISTS idx_invoice_lines_invoice
  ON billing.invoice_lines (invoice_id);

-- ── billing.invoices: widen invoices_number_when_issued to allow void without a number ──
-- Applied to dev+prod 2026-07-19. Voiding a draft (status draft → void) never assigns a
-- number — a draft never had a real document — but the original constraint only exempted
-- status='draft', so `markVoid` crashed with a CHECK violation on any draft void. Now
-- void is exempt too.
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



-- ============================================================================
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


-- SECTION 2 — INDEXES
-- Source: 02_indexes.sql. Every index is justified by a real query.
-- ============================================================================


-- ── universities ─────────────────────────────────────────────
-- Lookup active universities (browse/admin queries)
CREATE INDEX IF NOT EXISTS idx_universities_active
  ON universities (is_active)
  WHERE is_active = TRUE;

-- ── faculties ────────────────────────────────────────────────
-- getFacultiesByUniversity — primary access pattern
CREATE INDEX IF NOT EXISTS idx_faculties_university
  ON faculties (university_id);

-- ── study_programs ───────────────────────────────────────────
-- findActiveByFaculty — registration dropdown (primary access pattern)
CREATE INDEX IF NOT EXISTS idx_study_programs_faculty_active
  ON study_programs (faculty_id, is_active)
  WHERE is_active = TRUE;


-- ── licenses ─────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_licenses_status_plan ON licenses (status, plan);
CREATE INDEX IF NOT EXISTS idx_licenses_bound       ON licenses (bound_type, bound_id);
CREATE INDEX IF NOT EXISTS idx_licenses_expires     ON licenses (expires_at);

-- ── departments ──────────────────────────────────────────────
-- getDepartmentsByFaculty
CREATE INDEX IF NOT EXISTS idx_departments_faculty
  ON departments (faculty_id);

-- ── chairs ───────────────────────────────────────────────────
-- getChairsByDepartment
CREATE INDEX IF NOT EXISTS idx_chairs_department
  ON chairs (department_id);

-- ── faculty_managers ─────────────────────────────────────────
-- findByFaculty — scope-isolated FM queries
CREATE INDEX IF NOT EXISTS idx_faculty_managers_faculty
  ON faculty_managers (faculty_id);

-- ── assistants ───────────────────────────────────────────────
-- Admin listing queries filter by faculty/university
CREATE INDEX IF NOT EXISTS idx_assistants_faculty
  ON assistants ("facultyId")
  WHERE "facultyId" IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_assistants_university
  ON assistants ("universityId")
  WHERE "universityId" IS NOT NULL;

-- (email UNIQUE constraint already creates an index — nothing extra needed)

-- ── subjects ─────────────────────────────────────────────────
-- findSubjectsByAssistant filters active subjects by owner
CREATE INDEX IF NOT EXISTS idx_subjects_assistant_active
  ON subjects (assistant_id, "isActive")
  WHERE "isActive" = TRUE;

-- Subject list ordered by sort_order within an assistant
CREATE INDEX IF NOT EXISTS idx_subjects_sort_order
  ON subjects (assistant_id, sort_order);

-- Browsable/filter queries that filter by academicYear
CREATE INDEX IF NOT EXISTS idx_subjects_academic_year
  ON subjects (academic_year);

-- ── students ─────────────────────────────────────────────────
-- findByIndexNumber — registration dedup check
CREATE INDEX IF NOT EXISTS idx_students_index_number
  ON students ("indexNumber");

-- Queries that filter or group by grupa
CREATE INDEX IF NOT EXISTS idx_students_grupa
  ON students (grupa);

-- Active-student filtering in admin/listing queries
CREATE INDEX IF NOT EXISTS idx_students_is_active
  ON students ("isActive");

-- Admin listing by faculty
CREATE INDEX IF NOT EXISTS idx_students_faculty
  ON students ("facultyId")
  WHERE "facultyId" IS NOT NULL;

-- FM pending-approval queue
CREATE INDEX IF NOT EXISTS idx_students_pending_approval
  ON students ("facultyId", "isApproved")
  WHERE "isApproved" = FALSE;

-- email UNIQUE already covered by a column constraint.
-- (smer, indexNumber, enrollmentYear) uniqueness is a PARTIAL unique index so that
-- rows explicitly flagged with allowDuplicateIndex = TRUE are exempt — the rare but
-- valid case of two students sharing the same index in the same direction/year.
CREATE UNIQUE INDEX IF NOT EXISTS unique_student_enrollment
  ON students (smer, "indexNumber", "enrollmentYear")
  WHERE "allowDuplicateIndex" = FALSE;

-- ── sessions ─────────────────────────────────────────────────
-- findAllBySubject + report aggregations order by sessionNumber
CREATE INDEX IF NOT EXISTS idx_sessions_subject_number
  ON sessions (subject_id, "sessionNumber");

-- findByNumberSubjectAssistantAndType / deactivateByNumberSubjectAssistantAndType —
-- per-assistant natural key lookup (supersedes idx_sessions_subject_number for that path,
-- kept alongside it rather than dropped since other queries still order by subject+number alone).
CREATE INDEX IF NOT EXISTS idx_sessions_subject_assistant_number
  ON sessions (subject_id, assistant_id, "sessionNumber");

-- findConflictingAssistantAttendance — cross-assistant attendance lock-in check,
-- joins attendances -> sessions filtered by (subject_id, sessionType, assistant_id != ?)
CREATE INDEX IF NOT EXISTS idx_sessions_subject_type_assistant
  ON sessions (subject_id, "sessionType", assistant_id);

-- findActiveBySubject — filters isActive=true + qrExpiresAt
CREATE INDEX IF NOT EXISTS idx_sessions_active_expires
  ON sessions (subject_id, "isActive", "qrExpiresAt")
  WHERE "isActive" = TRUE;

-- QR scan lookup — high-frequency point query
CREATE INDEX IF NOT EXISTS idx_sessions_qr_token
  ON sessions ("qrToken");

CREATE INDEX IF NOT EXISTS idx_sessions_subject_created_at
  ON sessions (subject_id, "createdAt");

-- ── attendances ──────────────────────────────────────────────
-- getStatsBySubject — groups by session with student filter
CREATE INDEX IF NOT EXISTS idx_attendances_session_stats
  ON attendances (session_id, student_id, "recordedAt");

-- Per-student attendance history, newest first
CREATE INDEX IF NOT EXISTS attendances_idx_student_id_recordedat
  ON attendances (student_id, "recordedAt" DESC);

-- Recent-activity sweeps ordered by recordedAt
CREATE INDEX IF NOT EXISTS idx_attendances_recorded_at
  ON attendances ("recordedAt" DESC);

-- ── student_subjects ─────────────────────────────────────────
-- findEnrollment(studentId, subjectId) + enrollment checker
CREATE INDEX IF NOT EXISTS idx_student_subjects_subject_student
  ON student_subjects (subject_id, student_id);

-- findStudentSubjects — lists subjects for a student
CREATE INDEX IF NOT EXISTS idx_student_subjects_student_id
  ON student_subjects (student_id);
-- NOTE: a standalone (subject_id) index is intentionally absent — the composite
-- idx_student_subjects_subject_student (subject_id, student_id) already serves
-- subject-side lookups via its leftmost prefix. See 05_dedupe_indexes.sql.

-- findSubjectStudents — lists students ordered by enrolledAt
CREATE INDEX IF NOT EXISTS idx_student_subjects_enrolled
  ON student_subjects (subject_id, "enrolledAt" DESC);

-- ── subject_assistants ───────────────────────────────────────
-- Co-assistant lookups by assistant (subject_id side covered by the UNIQUE)
CREATE INDEX IF NOT EXISTS idx_subject_assistants_assistant
  ON subject_assistants (assistant_id);

-- ── notifications ────────────────────────────────────────────
-- Primary query: all notifications for a subject ordered by date
CREATE INDEX IF NOT EXISTS idx_notif_subject
  ON notifications (subject_id, "createdAt" DESC);

-- Targeted notifications lookup (target_student_id IS NOT NULL branch)
CREATE INDEX IF NOT EXISTS idx_notif_target_student
  ON notifications (target_student_id)
  WHERE target_student_id IS NOT NULL;

-- ── notification_reads ───────────────────────────────────────
-- Per-student read status lookup (JOIN condition in getUnreadCount / findAllByStudentPaged)
CREATE INDEX IF NOT EXISTS idx_notif_read_student
  ON notification_reads (student_id);

-- ── score_sheets ─────────────────────────────────────────────
-- listBySubject — primary access pattern for sheets
CREATE INDEX IF NOT EXISTS idx_score_sheets_subject
  ON score_sheets (subject_id);

-- Sheets owned by an assistant
CREATE INDEX IF NOT EXISTS idx_score_sheets_assistant
  ON score_sheets (assistant_id);

-- ── score_columns ────────────────────────────────────────────
-- getSheetFull loads all columns for a sheet
CREATE INDEX IF NOT EXISTS idx_score_columns_sheet
  ON score_columns (sheet_id);

-- ── score_rows ───────────────────────────────────────────────
-- getSheetFull loads all rows for a sheet
CREATE INDEX IF NOT EXISTS idx_score_rows_sheet
  ON score_rows (sheet_id);

-- Partial: StudentSheetQueryService finds a student's own row
CREATE INDEX IF NOT EXISTS idx_score_rows_student_id
  ON score_rows ("studentId")
  WHERE "studentId" IS NOT NULL;

-- ── score_cells ──────────────────────────────────────────────
-- Every cell load — cells fetched by row_id
CREATE INDEX IF NOT EXISTS idx_score_cells_row
  ON score_cells (row_id);

CREATE INDEX IF NOT EXISTS idx_score_cells_column
  ON score_cells (column_id);

-- upsert conflict detection — unique (row, column) pair is already enforced by the
-- UNIQUE (row_id, column_id) table constraint (score_cells_row_id_column_id_key).
-- No separate index needed; see 05_dedupe_indexes.sql.

-- ── sheet_versions ───────────────────────────────────────────
-- Version history queries filter + order by (sheet_id, createdAt)
CREATE INDEX IF NOT EXISTS idx_sheet_versions_sheet
  ON sheet_versions (sheet_id, "createdAt");

-- ── forms ────────────────────────────────────────────────────
-- FormBaseService lists forms by assistant
CREATE INDEX IF NOT EXISTS idx_forms_assistant
  ON forms (assistant_id);
-- listForAssistant joins shares by the form's subject for co-assistant visibility
CREATE INDEX IF NOT EXISTS idx_forms_subject
  ON forms (subject_id);
-- listAll() orders by createdAt DESC — covering index avoids filesort
CREATE INDEX IF NOT EXISTS idx_forms_created_at
  ON forms ("createdAt" DESC);
-- (publicToken UNIQUE constraint already creates an index)

-- ── form_shares ──────────────────────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS form_shares_form_assistant_unique ON form_shares (form_id, assistant_id);
CREATE INDEX IF NOT EXISTS idx_form_shares_assistant ON form_shares (assistant_id);

-- ── form_questions ───────────────────────────────────────────
-- Form detail queries load questions by form_id
CREATE INDEX IF NOT EXISTS idx_form_questions_form
  ON form_questions (form_id);

-- ── form_responses ───────────────────────────────────────────
-- FormResponseService queries responses by form_id
CREATE INDEX IF NOT EXISTS idx_form_responses_form
  ON form_responses (form_id);

-- Responses are listed newest-first within one form
CREATE INDEX IF NOT EXISTS idx_form_responses_form_submitted
  ON form_responses (form_id, "submittedAt" DESC);

-- One authenticated response per (form, student); anonymous rows (student_id IS NULL) are unconstrained.
CREATE UNIQUE INDEX IF NOT EXISTS form_responses_form_student_uniq
  ON form_responses (form_id, student_id)
  WHERE student_id IS NOT NULL;

-- ── posts ────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_posts_subject         ON posts (subject_id);
CREATE INDEX IF NOT EXISTS idx_posts_subject_created ON posts (subject_id, "createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_posts_assistant       ON posts (assistant_id);
CREATE INDEX IF NOT EXISTS idx_post_attachments_post ON post_attachments (post_id);

-- ── poll_options / poll_votes ────────────────────────────────
-- poll_votes' primary key (post_id, student_id) already covers per-post/per-student
-- lookups — no separate index needed there.
CREATE INDEX IF NOT EXISTS idx_poll_options_post ON poll_options (post_id);

-- ── materials ────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_materials_subject             ON materials (subject_id);
CREATE INDEX IF NOT EXISTS idx_materials_subject_folder      ON materials (subject_id, folder);
CREATE INDEX IF NOT EXISTS idx_materials_assistant           ON materials (assistant_id);
CREATE INDEX IF NOT EXISTS idx_material_attachments_material ON material_attachments (material_id);

-- ── question_banks ───────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_question_banks_subject   ON question_banks (subject_id);
CREATE INDEX IF NOT EXISTS idx_question_banks_assistant ON question_banks (assistant_id);

-- ── question_bank_subjects ───────────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS uq_question_bank_subjects_bank_subject ON question_bank_subjects (bank_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_question_bank_subjects_subject ON question_bank_subjects (subject_id);

-- ── questions ────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_questions_bank            ON questions (bank_id);
CREATE INDEX IF NOT EXISTS idx_question_options_question ON question_options (question_id);

-- ── quizzes ──────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_quizzes_opens_closes  ON quizzes (subject_id, "opensAt", "closesAt");

-- ── quiz_questions ───────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz   ON quiz_questions (quiz_id);

-- ── quiz_attempts ────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_student      ON quiz_attempts (student_id);
-- autoSubmit + countAttempts filter na submitted — pokriva WHERE submittedAt IS NOT NULL
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_quiz_student_submitted ON quiz_attempts (quiz_id, student_id, "submittedAt");

-- ── attempt_answers ──────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_attempt_answers_attempt ON attempt_answers (attempt_id);

-- ── practical_activities ─────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_practical_activities_subject ON practical_activities (subject_id);

-- ── activity_attachments ─────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_activity_attachments_activity ON activity_attachments (activity_id);

-- ── activity_submissions ─────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_activity_submissions_activity ON activity_submissions (activity_id);

-- ── submission_files ─────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_submission_files_submission ON submission_files (submission_id);
-- "Tapiz AntiCheat" exact-match duplicate grouping (WHERE "contentHash" IS NOT NULL)
CREATE INDEX IF NOT EXISTS idx_submission_files_hash ON submission_files ("contentHash");

-- ── assistant_todos ──────────────────────────────────────────
-- listByAssistant — primary access pattern
CREATE INDEX IF NOT EXISTS idx_assistant_todos_assistant ON assistant_todos (assistant_id);

-- ── question_tags ─────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_question_tags_bank                   ON question_tags (bank_id);
CREATE INDEX IF NOT EXISTS idx_question_tag_assignments_question    ON question_tag_assignments (question_id);
CREATE INDEX IF NOT EXISTS idx_question_tag_assignments_tag         ON question_tag_assignments (tag_id);

-- ── material_public_tokens ────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_material_public_tokens_material ON material_public_tokens (material_id);
-- token lookups served by the UNIQUE (token) constraint (material_public_tokens_token_key);
-- a separate index would be redundant. See 05_dedupe_indexes.sql.
CREATE INDEX IF NOT EXISTS idx_news_posts_published ON news_posts (is_published, published_at);
CREATE INDEX IF NOT EXISTS idx_news_posts_created_at ON news_posts (created_at);

-- ── audit_logs ────────────────────────────────────────────────
-- Faculty-scoped view (faculty_manager / assistant)
CREATE INDEX IF NOT EXISTS idx_audit_faculty_created ON audit_logs (faculty_id, created_at DESC);
-- Actor-scoped lookups
CREATE INDEX IF NOT EXISTS idx_audit_actor_created   ON audit_logs (actor_id,   created_at DESC);
-- Purge cron (DELETE WHERE created_at < cutoff)
CREATE INDEX IF NOT EXISTS idx_audit_created_at      ON audit_logs (created_at DESC);

-- ── posts (scheduled release) ─────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_posts_publish_at ON posts (publish_at) WHERE publish_at IS NOT NULL;

-- ── materials (scheduled release) ────────────────────────────
CREATE INDEX IF NOT EXISTS idx_materials_publish_at ON materials (publish_at) WHERE publish_at IS NOT NULL;

-- ── office_hours_slots ────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_oh_slots_assistant  ON office_hours_slots (assistant_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_oh_slots_subject    ON office_hours_slots (subject_id)  WHERE subject_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ohs_starts          ON office_hours_slots (starts_at);
CREATE INDEX IF NOT EXISTS idx_oh_bookings_student ON office_hours_bookings (student_id);

-- ── activity_logs ─────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_activity_logs_assistant ON activity_logs (assistant_id, created_at DESC) WHERE assistant_id IS NOT NULL;

-- ── content_drafts ────────────────────────────────────────────
-- Purge cron (DELETE WHERE expires_at < NOW())
CREATE INDEX IF NOT EXISTS idx_drafts_expires_at ON content_drafts (expires_at);

-- ── documents feature ─────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_document_folders_subject   ON document_folders (subject_id);
CREATE INDEX IF NOT EXISTS idx_document_folders_parent    ON document_folders (parent_id);
CREATE INDEX IF NOT EXISTS idx_document_folders_assistant ON document_folders (assistant_id);

CREATE INDEX IF NOT EXISTS idx_documents_subject         ON documents (subject_id);
CREATE INDEX IF NOT EXISTS idx_documents_folder          ON documents (folder_id);
CREATE INDEX IF NOT EXISTS idx_documents_owner           ON documents (owner_assistant_id);
-- Lease expiry sweeps
CREATE INDEX IF NOT EXISTS idx_documents_editing_expires ON documents (editing_expires_at);

-- One share row per (document, assistant) and per (folder, assistant)
CREATE UNIQUE INDEX IF NOT EXISTS document_shares_document_assistant_unique ON document_shares (document_id, assistant_id);
CREATE UNIQUE INDEX IF NOT EXISTS document_shares_folder_assistant_unique   ON document_shares (folder_id, assistant_id);
-- "Shared with me" lookup
CREATE INDEX IF NOT EXISTS idx_document_shares_assistant ON document_shares (assistant_id);

-- ── plan_definitions ─────────────────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS plan_definitions_name_unique ON plan_definitions (name);

-- ── api_keys ─────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_api_keys_university ON api_keys ("universityId");
CREATE INDEX IF NOT EXISTS idx_api_keys_faculty    ON api_keys ("facultyId");

-- ── department_quota_allocations ──────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS department_quota_allocations_department_id_unique ON department_quota_allocations (department_id);

-- ── usage_snapshots ────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_usage_snapshots_bound_captured ON usage_snapshots (bound_type, bound_id, captured_at);

-- ── rooms / room_equipment / resources / resource_bookings ─────────────────────────────
CREATE INDEX IF NOT EXISTS idx_rooms_faculty             ON rooms (faculty_id);
CREATE INDEX IF NOT EXISTS idx_rooms_faculty_active      ON rooms (faculty_id, is_active);
CREATE INDEX IF NOT EXISTS idx_room_equipment_room       ON room_equipment (room_id);
CREATE INDEX IF NOT EXISTS idx_resources_faculty        ON resources (faculty_id);
CREATE INDEX IF NOT EXISTS idx_resources_faculty_active  ON resources (faculty_id, is_active);
CREATE INDEX IF NOT EXISTS idx_rb_resource               ON resource_bookings (resource_id);
CREATE INDEX IF NOT EXISTS idx_rb_resource_status_time    ON resource_bookings (resource_id, status, start_time);
CREATE INDEX IF NOT EXISTS idx_rb_room                   ON resource_bookings (room_id);
CREATE INDEX IF NOT EXISTS idx_rb_room_status_time       ON resource_bookings (room_id, status, start_time);
CREATE INDEX IF NOT EXISTS idx_rb_booked_by               ON resource_bookings (booked_by_user_id, booked_by_role);
-- FM approval-tab query: pending requests across the faculty's resources.
CREATE INDEX IF NOT EXISTS idx_rb_status                  ON resource_bookings (status);
CREATE INDEX IF NOT EXISTS idx_rbe_booking               ON resource_booking_equipment (booking_id);
CREATE INDEX IF NOT EXISTS idx_rbe_resource              ON resource_booking_equipment (resource_id);

-- ── timetable_versions / timetable_entries / timetable_entry_instructors /
--    timetable_change_requests / timetable_version_history ─────────────────────────────
CREATE INDEX IF NOT EXISTS idx_timetable_versions_lookup        ON timetable_versions (faculty_id, study_program_id, semester, academic_year, status);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_version_day    ON timetable_entries (version_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_room_day       ON timetable_entries (room_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_version_subject ON timetable_entries (version_id, subject_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_timetable_entry_instructor ON timetable_entry_instructors (entry_id, assistant_id);
CREATE INDEX IF NOT EXISTS idx_timetable_entry_instructors_assistant_entry ON timetable_entry_instructors (assistant_id, entry_id);
CREATE INDEX IF NOT EXISTS idx_timetable_change_requests_entry_status ON timetable_change_requests (entry_id, status);
CREATE INDEX IF NOT EXISTS idx_timetable_change_requests_requester ON timetable_change_requests (requested_by_user_id);
CREATE INDEX IF NOT EXISTS idx_timetable_version_history_version ON timetable_version_history (version_id, created_at);

-- ── student_groups / teacher_availability / room_availability / locking ────────────────
CREATE INDEX IF NOT EXISTS idx_student_groups_faculty_program ON student_groups (faculty_id, study_program_id);
CREATE INDEX IF NOT EXISTS idx_student_groups_parent          ON student_groups (parent_group_id);
CREATE INDEX IF NOT EXISTS idx_teacher_availability_assistant_day ON teacher_availability (assistant_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_room_availability_room_day     ON room_availability (room_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_student_group ON timetable_entries (student_group_id);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_locked        ON timetable_entries (version_id, is_locked);

-- ── decks feature (Tapiz Slides) ──────────────────────────────
CREATE INDEX IF NOT EXISTS idx_deck_folders_subject   ON deck_folders (subject_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_deck_folders_parent    ON deck_folders (parent_id);
CREATE INDEX IF NOT EXISTS idx_deck_folders_assistant ON deck_folders (assistant_id);

CREATE INDEX IF NOT EXISTS idx_decks_subject          ON decks (subject_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_decks_folder           ON decks (folder_id);
CREATE INDEX IF NOT EXISTS idx_decks_owner            ON decks (owner_assistant_id);
-- Lease expiry sweeps
CREATE INDEX IF NOT EXISTS idx_decks_editing_expires  ON decks (editing_expires_at);

-- One share row per (deck, assistant) and per (folder, assistant).
-- PARTIAL on purpose: a share row targets a deck XOR a folder (see deck_shares_target_check), so the
-- unused column is NULL. A non-partial index here would not match the ON CONFLICT predicate the
-- repositories use, and would diverge from what production actually has.
CREATE UNIQUE INDEX IF NOT EXISTS deck_shares_deck_assistant_unique
  ON deck_shares (deck_id, assistant_id) WHERE deck_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS deck_shares_folder_assistant_unique
  ON deck_shares (folder_id, assistant_id) WHERE folder_id IS NOT NULL;
-- "Shared with me" lookup
CREATE INDEX IF NOT EXISTS idx_deck_shares_assistant  ON deck_shares (assistant_id);


-- ============================================================================
-- ── data-quality remediation ────────────────────────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS uq_dq_remediation_scope_idempotency
  ON data_quality_remediation_runs (
    COALESCE(university_id, 0), COALESCE(faculty_id, 0), idempotency_key
  );
CREATE INDEX IF NOT EXISTS idx_dq_remediation_runs_scope_created
  ON data_quality_remediation_runs (university_id, faculty_id, created_at);
CREATE INDEX IF NOT EXISTS idx_dq_remediation_runs_status
  ON data_quality_remediation_runs (status);
CREATE INDEX IF NOT EXISTS idx_dq_remediation_runs_status_lease
  ON data_quality_remediation_runs (status, lease_until);
CREATE INDEX IF NOT EXISTS idx_dq_remediation_items_run_status
  ON data_quality_remediation_items (run_id, status);
CREATE INDEX IF NOT EXISTS idx_dq_remediation_items_exception
  ON data_quality_remediation_items (exception_id);

-- ── API usage and soft quotas ───────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_api_usage_hourly_scope_time
  ON api_usage_hourly (university_id, faculty_id, bucket_start DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_hourly_key_time
  ON api_usage_hourly (api_key_id, bucket_start DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_hourly_operation_time
  ON api_usage_hourly (operation_id, bucket_start DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_alerts_key_created
  ON api_usage_alerts (api_key_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_alerts_unacknowledged
  ON api_usage_alerts (created_at DESC) WHERE acknowledged_at IS NULL;

-- ── webhooks and transactional outbox ──────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_webhook_endpoints_scope_active
  ON webhook_endpoints (university_id, faculty_id, active);
CREATE INDEX IF NOT EXISTS idx_webhook_subscriptions_event_active
  ON webhook_subscriptions (event_type, active);
CREATE INDEX IF NOT EXISTS idx_outbox_events_pending
  ON outbox_events (published_at, created_at) WHERE published_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_queue
  ON webhook_deliveries (status, next_attempt_at, locked_until);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_endpoint_created
  ON webhook_deliveries (endpoint_id, created_at DESC);

-- ── SIS/ERP synchronization ─────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_sis_connectors_faculty_active
  ON sis_connectors (faculty_id, is_active);
CREATE INDEX IF NOT EXISTS idx_sis_entity_mappings_connector_entity
  ON sis_entity_mappings (connector_id, entity_type);
CREATE INDEX IF NOT EXISTS idx_sis_sync_runs_connector_created
  ON sis_sync_runs (connector_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_sis_sync_runs_active
  ON sis_sync_runs (connector_id) WHERE status IN ('queued', 'running');
CREATE INDEX IF NOT EXISTS idx_sis_sync_items_run
  ON sis_sync_items (run_id);
CREATE INDEX IF NOT EXISTS idx_sis_sync_conflicts_connector_status
  ON sis_sync_conflicts (connector_id, status, created_at DESC);

-- ── course design workspace ─────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_course_designs_draft_updated
  ON course_designs (draft_updated_at);


-- SECTION 3 — STORAGE / AUTOVACUUM TUNING
-- Source: migrations/2026-07-27_autosave_bloat_tuning.sql.
--
-- Decks and Docs autosave every 30s and rewrite a whole jsonb document each
-- time, so they generate dead tuples far faster than the 20% default
-- threshold reacts to. The TOAST relations are tuned explicitly because the
-- parent table's settings do not propagate to them, and that is where nearly
-- all of the garbage actually lives.
-- ============================================================================

-- Tapiz Decks — 30s autosave rewrites the whole `slides` jsonb.
ALTER TABLE decks SET (
  autovacuum_vacuum_scale_factor = 0.02,
  autovacuum_vacuum_threshold    = 25,
  autovacuum_analyze_scale_factor = 0.05
);
ALTER TABLE decks SET (
  toast.autovacuum_vacuum_scale_factor = 0.02,
  toast.autovacuum_vacuum_threshold    = 25
);

-- Tapiz Docs — same autosave design (Decks was modelled on it), same profile.
ALTER TABLE documents SET (
  autovacuum_vacuum_scale_factor = 0.02,
  autovacuum_vacuum_threshold    = 25,
  autovacuum_analyze_scale_factor = 0.05
);
ALTER TABLE documents SET (
  toast.autovacuum_vacuum_scale_factor = 0.02,
  toast.autovacuum_vacuum_threshold    = 25
);



-- ============================================================================
-- SECTION 4 — pg_cron RETENTION JOBS
-- Source: 03_pg_cron.sql. Requires the pg_cron extension
-- (Aiven: Services -> Extensions -> pg_cron). cron.schedule() is idempotent
-- by job name, so re-running only updates the existing schedule.
-- ============================================================================


CREATE EXTENSION IF NOT EXISTS pg_cron;

-- NOTE: cleanup-uptime-checks job je uklonjen — uptime_checks je preseljen
-- u zaseban status sajt (tapiz-cloud-status, sopstvena baza).

-- 2. Notifications + reads older than 30 days (notification_reads cascade-deleted)
SELECT cron.schedule(
  'cleanup-notifications',
  '5 1 * * *',
  $$DELETE FROM notifications WHERE "createdAt" < NOW() - INTERVAL '30 days'$$
);

-- 3. Audit logs older than 90 days
SELECT cron.schedule(
  'cleanup-audit-logs',
  '10 1 * * *',
  $$DELETE FROM audit_logs WHERE created_at < NOW() - INTERVAL '90 days'$$
);

-- 4. Activity logs older than 90 days
SELECT cron.schedule(
  'cleanup-activity-logs',
  '12 1 * * *',
  $$DELETE FROM activity_logs WHERE created_at < NOW() - INTERVAL '90 days'$$
);

-- 5. Abandoned (never submitted) quiz attempts older than 7 days
SELECT cron.schedule(
  'cleanup-abandoned-attempts',
  '15 1 * * *',
  $$DELETE FROM quiz_attempts
    WHERE "submittedAt" IS NULL
      AND "startedAt" < NOW() - INTERVAL '7 days'$$
);

-- 6. Null out draftAnswers on submitted attempts — data is in attempt_answers, draft is waste
SELECT cron.schedule(
  'nullify-draft-answers',
  '20 1 * * *',
  $$UPDATE quiz_attempts
    SET "draftAnswers" = NULL
    WHERE "submittedAt" IS NOT NULL
      AND "draftAnswers" IS NOT NULL$$
);

-- 7. After 90 days keep score history, but remove per-question resolution details
SELECT cron.schedule(
  'cleanup-old-attempt-answers',
  '25 1 * * *',
  $$DELETE FROM attempt_answers
    WHERE attempt_id IN (
      SELECT id
      FROM quiz_attempts
      WHERE "submittedAt" IS NOT NULL
        AND "submittedAt" < NOW() - INTERVAL '90 days'
    )$$
);

SELECT cron.schedule(
  'redact-old-attempt-payload',
  '26 1 * * *',
  $$UPDATE quiz_attempts
    SET
      "questionOrder" = '[]'::jsonb,
      "optionOrders" = '{}'::jsonb,
      "draftAnswers" = NULL
    WHERE "submittedAt" IS NOT NULL
      AND "submittedAt" < NOW() - INTERVAL '90 days'$$
);

-- 8. Remove score sheet version history only for sheets whose entire history
-- is older than 30 days. This is conservative on purpose: versions can be
-- stored as diffs via parentVersionId, so deleting only some old rows could
-- break reconstruction for newer versions.
SELECT cron.schedule(
  'cleanup-stale-sheet-versions',
  '30 1 * * *',
  $$DELETE FROM sheet_versions sv
    WHERE sv.sheet_id IN (
      SELECT sheet_id
      FROM sheet_versions
      GROUP BY sheet_id
      HAVING MAX("createdAt") < NOW() - INTERVAL '30 days'
    )$$
);

-- 9. License expiry cron entry runs hourly.
-- The API endpoint is also exposed as POST /api/admin/licenses/expire-due for GitHub Actions/Vercel cron.
SELECT cron.schedule('tapiz-license-expire-hourly', '0 * * * *', $$
  UPDATE licenses
     SET status = 'expired', updated_at = NOW()
   WHERE status = 'active'
     AND expires_at IS NOT NULL
     AND expires_at <= NOW();
$$);

COMMIT;
