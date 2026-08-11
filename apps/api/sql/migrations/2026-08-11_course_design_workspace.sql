BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

-- Production-safe, additive migration:
--   * creates one new table and one new index in public;
--   * does not ALTER, UPDATE, DELETE or backfill any existing application table;
--   * rolls back completely if the expected parent schema or postconditions differ.
DO $$
BEGIN
  IF to_regclass('public.subjects') IS NULL THEN
    RAISE EXCEPTION 'course_designs migration requires public.subjects';
  END IF;
  IF to_regclass('public.assistants') IS NULL THEN
    RAISE EXCEPTION 'course_designs migration requires public.assistants';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.course_designs (
  subject_id INTEGER PRIMARY KEY REFERENCES public.subjects(id) ON DELETE CASCADE,
  published_plan JSONB NOT NULL DEFAULT '{"prerequisites":[],"estimates":[],"scheduleChanges":[]}'::jsonb,
  draft_plan JSONB,
  draft_base_version INTEGER,
  version INTEGER NOT NULL DEFAULT 1,
  draft_assistant_id INTEGER REFERENCES public.assistants(id) ON DELETE SET NULL,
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

CREATE INDEX IF NOT EXISTS idx_course_designs_draft_updated
  ON public.course_designs(draft_updated_at);

DO $$
DECLARE
  invalid_columns TEXT;
BEGIN
  SELECT string_agg(expected.column_name, ', ' ORDER BY expected.column_name)
    INTO invalid_columns
  FROM (VALUES
    ('subject_id', 'integer', 'NO'),
    ('published_plan', 'jsonb', 'NO'),
    ('draft_plan', 'jsonb', 'YES'),
    ('draft_base_version', 'integer', 'YES'),
    ('version', 'integer', 'NO'),
    ('draft_assistant_id', 'integer', 'YES'),
    ('draft_updated_at', 'timestamp with time zone', 'YES'),
    ('published_at', 'timestamp with time zone', 'YES'),
    ('updated_at', 'timestamp with time zone', 'NO')
  ) AS expected(column_name, data_type, is_nullable)
  LEFT JOIN information_schema.columns actual
    ON actual.table_schema = 'public'
   AND actual.table_name = 'course_designs'
   AND actual.column_name = expected.column_name
  WHERE actual.column_name IS NULL
     OR actual.data_type <> expected.data_type
     OR actual.is_nullable <> expected.is_nullable;

  IF invalid_columns IS NOT NULL THEN
    RAISE EXCEPTION 'public.course_designs has missing or incompatible columns: %', invalid_columns;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.course_designs'::regclass AND contype = 'p'
  ) THEN
    RAISE EXCEPTION 'public.course_designs primary key is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.course_designs'::regclass
      AND confrelid = 'public.subjects'::regclass
      AND contype = 'f'
  ) THEN
    RAISE EXCEPTION 'public.course_designs subject foreign key is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.course_designs'::regclass
      AND confrelid = 'public.assistants'::regclass
      AND contype = 'f'
  ) THEN
    RAISE EXCEPTION 'public.course_designs assistant foreign key is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.course_designs'::regclass
      AND conname = 'ck_course_designs_version_positive'
      AND contype = 'c'
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.course_designs'::regclass
      AND conname = 'ck_course_designs_draft_version_pair'
      AND contype = 'c'
  ) THEN
    RAISE EXCEPTION 'public.course_designs CHECK constraints are missing';
  END IF;

  IF to_regclass('public.idx_course_designs_draft_updated') IS NULL THEN
    RAISE EXCEPTION 'public.idx_course_designs_draft_updated is missing';
  END IF;
END $$;

COMMIT;
