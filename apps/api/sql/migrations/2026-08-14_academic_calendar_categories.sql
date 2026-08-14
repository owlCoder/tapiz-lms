-- Faculty-scoped work-calendar legend and custom category support.
-- This follow-up must run after 2026-08-13_academic_release_calendars.sql.

BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

DO $$
BEGIN
  IF to_regclass('public.academic_calendar_periods') IS NULL THEN
    RAISE EXCEPTION 'Missing prerequisite table public.academic_calendar_periods';
  END IF;
  IF to_regclass('public.faculties') IS NULL THEN
    RAISE EXCEPTION 'Missing prerequisite table public.faculties';
  END IF;
END
$$;

ALTER TABLE academic_calendar_periods
  ADD COLUMN IF NOT EXISTS category_key varchar(60);
UPDATE academic_calendar_periods SET category_key = kind WHERE category_key IS NULL;

CREATE TABLE IF NOT EXISTS academic_calendar_categories (
  id serial PRIMARY KEY,
  faculty_id integer NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  key varchar(60) NOT NULL,
  label varchar(80) NOT NULL,
  color varchar(7) NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_by_user_id integer NOT NULL,
  updated_by_user_id integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT academic_calendar_categories_key_valid CHECK (key ~ '^[a-z][a-z0-9_-]{1,59}$'),
  CONSTRAINT academic_calendar_categories_color_valid CHECK (color ~ '^#[0-9A-Fa-f]{6}$')
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_academic_calendar_categories_faculty_key
  ON academic_calendar_categories (faculty_id, key);
CREATE INDEX IF NOT EXISTS idx_academic_calendar_categories_faculty
  ON academic_calendar_categories (faculty_id, sort_order);

COMMIT;
