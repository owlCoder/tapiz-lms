-- Active: 1775978715499@@***REMOVED***@18786@defaultdb
-- Run after 01_create.sql

-- 5. Self-enrollment flag
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS "allowSelfEnrollment" BOOLEAN NOT NULL DEFAULT FALSE;

-- 1. Subject ordering
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
UPDATE subjects s SET sort_order = sub.rn - 1
FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY assistant_id ORDER BY "createdAt" ASC) AS rn FROM subjects) sub
WHERE s.id = sub.id;

-- 2. Academic year
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS academic_year VARCHAR(9);
UPDATE subjects SET academic_year = (
  CASE WHEN EXTRACT(MONTH FROM NOW()) >= 9
    THEN EXTRACT(YEAR FROM NOW())::TEXT || '/' || (EXTRACT(YEAR FROM NOW()) + 1)::TEXT
    ELSE (EXTRACT(YEAR FROM NOW()) - 1)::TEXT || '/' || EXTRACT(YEAR FROM NOW())::TEXT
  END
) WHERE academic_year IS NULL;
ALTER TABLE subjects ALTER COLUMN academic_year SET NOT NULL, ALTER COLUMN academic_year SET DEFAULT '';

-- 3. Fix unique constraint (name + code + academic_year instead of code alone)
ALTER TABLE subjects DROP CONSTRAINT IF EXISTS subjects_code_key;
ALTER TABLE subjects ADD CONSTRAINT subjects_name_code_year_unique UNIQUE (name, code, academic_year);

-- 4. TOTP 2FA columns
ALTER TABLE assistants
  ADD COLUMN IF NOT EXISTS "twoFactorMethod" VARCHAR(10) NOT NULL DEFAULT 'email',
  ADD COLUMN IF NOT EXISTS "totpSecret" TEXT,
  ADD COLUMN IF NOT EXISTS "totpRecoveryCodes" TEXT;

ALTER TABLE students
  ADD COLUMN IF NOT EXISTS "twoFactorMethod" VARCHAR(10) NOT NULL DEFAULT 'email',
  ADD COLUMN IF NOT EXISTS "totpSecret" TEXT,
  ADD COLUMN IF NOT EXISTS "totpRecoveryCodes" TEXT;

-- 6. Form scheduling: optional open/close dates
ALTER TABLE forms
  ADD COLUMN IF NOT EXISTS "openAt"  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "closeAt" TIMESTAMPTZ;

-- 7. Student group number (1-100)
ALTER TABLE students ADD COLUMN IF NOT EXISTS grupa SMALLINT;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_subjects_sort_order ON subjects (assistant_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_subjects_academic_year ON subjects (academic_year);
CREATE INDEX IF NOT EXISTS idx_students_grupa ON students (grupa);
