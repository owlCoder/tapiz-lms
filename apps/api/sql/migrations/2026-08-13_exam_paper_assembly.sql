BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

DO $$
BEGIN
  IF to_regclass('public.subjects') IS NULL
     OR to_regclass('public.assistants') IS NULL
     OR to_regclass('public.exam_terms') IS NULL THEN
    RAISE EXCEPTION 'exam paper migration requires subjects, assistants, and exam_terms';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.exam_paper_packages (
  id SERIAL PRIMARY KEY,
  subject_id INTEGER NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  exam_term_id INTEGER REFERENCES public.exam_terms(id) ON DELETE SET NULL,
  title VARCHAR(200) NOT NULL,
  bank_id INTEGER NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'draft',
  version INTEGER NOT NULL DEFAULT 1,
  seed VARCHAR(128) NOT NULL,
  variant_count INTEGER NOT NULL,
  snapshot_hash VARCHAR(64) NOT NULL,
  export_metadata JSONB NOT NULL,
  created_by INTEGER NOT NULL REFERENCES public.assistants(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finalized_by INTEGER REFERENCES public.assistants(id) ON DELETE SET NULL,
  finalized_at TIMESTAMPTZ,
  CONSTRAINT ck_exam_paper_packages_status CHECK (status IN ('draft', 'finalized')),
  CONSTRAINT ck_exam_paper_packages_finalization CHECK (
    (status = 'draft' AND finalized_by IS NULL AND finalized_at IS NULL)
    OR (status = 'finalized' AND finalized_at IS NOT NULL)
  ),
  CONSTRAINT ck_exam_paper_packages_version_positive CHECK (version > 0),
  CONSTRAINT ck_exam_paper_packages_variant_count CHECK (variant_count BETWEEN 1 AND 20)
);

CREATE TABLE IF NOT EXISTS public.exam_paper_questions (
  id SERIAL PRIMARY KEY,
  package_id INTEGER NOT NULL REFERENCES public.exam_paper_packages(id) ON DELETE CASCADE,
  source_question_id INTEGER NOT NULL,
  position INTEGER NOT NULL,
  text TEXT NOT NULL,
  type VARCHAR(16) NOT NULL,
  points DOUBLE PRECISION NOT NULL,
  explanation TEXT,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  outcome VARCHAR(200),
  topic VARCHAR(200),
  difficulty VARCHAR(16) NOT NULL DEFAULT 'unspecified',
  CONSTRAINT uq_exam_paper_questions_package_position UNIQUE (package_id, position),
  CONSTRAINT ck_exam_paper_questions_position CHECK (position >= 0),
  CONSTRAINT ck_exam_paper_questions_type CHECK (type IN ('single', 'multiple', 'truefalse')),
  CONSTRAINT ck_exam_paper_questions_points CHECK (points >= 0),
  CONSTRAINT ck_exam_paper_questions_options CHECK (jsonb_typeof(options) = 'array'),
  CONSTRAINT ck_exam_paper_questions_difficulty CHECK (difficulty IN ('unspecified', 'easy', 'medium', 'hard'))
);

CREATE TABLE IF NOT EXISTS public.exam_paper_variants (
  id SERIAL PRIMARY KEY,
  package_id INTEGER NOT NULL REFERENCES public.exam_paper_packages(id) ON DELETE CASCADE,
  variant_number INTEGER NOT NULL,
  seed VARCHAR(160) NOT NULL,
  question_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  option_orders JSONB NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT uq_exam_paper_variants_package_number UNIQUE (package_id, variant_number),
  CONSTRAINT ck_exam_paper_variants_number CHECK (variant_number BETWEEN 1 AND 20),
  CONSTRAINT ck_exam_paper_variants_question_ids CHECK (jsonb_typeof(question_ids) = 'array'),
  CONSTRAINT ck_exam_paper_variants_option_orders CHECK (jsonb_typeof(option_orders) = 'object')
);

CREATE INDEX IF NOT EXISTS idx_exam_paper_packages_subject
  ON public.exam_paper_packages(subject_id, created_at);
CREATE INDEX IF NOT EXISTS idx_exam_paper_packages_term
  ON public.exam_paper_packages(exam_term_id);
CREATE INDEX IF NOT EXISTS idx_exam_paper_questions_package
  ON public.exam_paper_questions(package_id);
CREATE INDEX IF NOT EXISTS idx_exam_paper_variants_package
  ON public.exam_paper_variants(package_id);

COMMIT;
