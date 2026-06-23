-- ============================================================
-- 05_form_responses_student_prod.sql  —  PROD migracija: forme vezane za predmet
-- ------------------------------------------------------------
-- Namena: dodaje form_responses.student_id da bi se autentifikovani studentski
-- odgovor vezao za studenta (Google-Forms stil). Anonimni public-token submit
-- ostaje netaknut (student_id IS NULL).
--
-- Bezbedno za jednokratno pokretanje; idempotentno (IF NOT EXISTS svuda).
-- Preduslov: public.form_responses i public.students postoje (01_create.sql).
-- Pokreni kao jedan psql skript:
--     psql "$PROD_DATABASE_URL" -v ON_ERROR_STOP=1 -f sql/prod/05_form_responses_student_prod.sql
-- ============================================================

BEGIN;

ALTER TABLE form_responses
  ADD COLUMN IF NOT EXISTS student_id INTEGER
  REFERENCES students(id) ON DELETE SET NULL;

-- One authenticated response per (form, student); anonymous rows (student_id IS NULL) are unconstrained.
CREATE UNIQUE INDEX IF NOT EXISTS form_responses_form_student_uniq
  ON form_responses (form_id, student_id)
  WHERE student_id IS NOT NULL;

COMMIT;
