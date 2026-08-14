-- Academic calendar and content release scheduling.
-- Exclusion constraints are the database-level guard against concurrent overlapping writes.

BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

DO $$
BEGIN
  IF to_regclass('public.subjects') IS NULL THEN
    RAISE EXCEPTION 'Missing prerequisite table public.subjects';
  END IF;
END
$$;

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS academic_calendar_periods (
  id serial PRIMARY KEY,
  scope_type varchar(20) NOT NULL,
  scope_id integer NOT NULL,
  academic_year varchar(9) NOT NULL,
  kind varchar(20) NOT NULL,
  name varchar(200) NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  created_by_user_id integer NOT NULL,
  updated_by_user_id integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT academic_calendar_periods_dates_valid CHECK (starts_at < ends_at),
  CONSTRAINT academic_calendar_periods_scope_valid CHECK (scope_type IN ('university', 'faculty')),
  CONSTRAINT academic_calendar_periods_kind_valid CHECK (kind IN ('semester', 'teaching', 'non_working', 'make_up', 'exam', 'important', 'term', 'enrollment', 'holiday', 'custom'))
);

CREATE INDEX IF NOT EXISTS idx_academic_calendar_periods_scope_dates
  ON academic_calendar_periods (scope_type, scope_id, starts_at, ends_at);

ALTER TABLE academic_calendar_periods
  DROP CONSTRAINT IF EXISTS academic_calendar_periods_kind_valid;
ALTER TABLE academic_calendar_periods
  ADD CONSTRAINT academic_calendar_periods_kind_valid CHECK (kind IN ('semester', 'teaching', 'non_working', 'make_up', 'exam', 'important', 'term', 'enrollment', 'holiday', 'custom'));

ALTER TABLE academic_calendar_periods
  DROP CONSTRAINT IF EXISTS academic_calendar_periods_no_overlap;
ALTER TABLE academic_calendar_periods
  ADD CONSTRAINT academic_calendar_periods_no_overlap
  EXCLUDE USING gist (
    scope_type WITH =,
    scope_id WITH =,
    kind WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  );


CREATE TABLE IF NOT EXISTS academic_calendar_blackouts (
  id serial PRIMARY KEY,
  scope_type varchar(20) NOT NULL,
  scope_id integer NOT NULL,
  name varchar(200) NOT NULL,
  reason text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  created_by_user_id integer NOT NULL,
  updated_by_user_id integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT academic_calendar_blackouts_dates_valid CHECK (starts_at < ends_at),
  CONSTRAINT academic_calendar_blackouts_scope_valid CHECK (scope_type IN ('university', 'faculty'))
);

CREATE INDEX IF NOT EXISTS idx_academic_calendar_blackouts_scope_dates
  ON academic_calendar_blackouts (scope_type, scope_id, starts_at, ends_at);

ALTER TABLE academic_calendar_blackouts
  DROP CONSTRAINT IF EXISTS academic_calendar_blackouts_no_overlap;
ALTER TABLE academic_calendar_blackouts
  ADD CONSTRAINT academic_calendar_blackouts_no_overlap
  EXCLUDE USING gist (
    scope_type WITH =,
    scope_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  );

CREATE TABLE IF NOT EXISTS release_calendar_entries (
  id serial PRIMARY KEY,
  content_type varchar(20) NOT NULL,
  content_id integer NOT NULL,
  subject_id integer NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title varchar(300) NOT NULL,
  release_at timestamptz NOT NULL,
  created_by_user_id integer NOT NULL,
  updated_by_user_id integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT release_calendar_content_type_valid CHECK (content_type IN ('material', 'post', 'form', 'quiz', 'practical', 'document', 'deck'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_release_calendar_content
  ON release_calendar_entries (content_type, content_id);
CREATE INDEX IF NOT EXISTS idx_release_calendar_subject_release_at
  ON release_calendar_entries (subject_id, release_at);
CREATE INDEX IF NOT EXISTS idx_release_calendar_release_at
  ON release_calendar_entries (release_at);

COMMIT;
