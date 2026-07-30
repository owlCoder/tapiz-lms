-- Subject identity is (code, academic_year, smer).
--
-- The duplicate check in SubjectBaseService used to be (name, code, academic_year). Because `name`
-- is free text, the same subject could be created twice for one code+year simply by typing a
-- different name ("ODP" vs "Osnove distribuiranog programiranja") — which is exactly what happened
-- on the dev database (subjects 1 and 46, both ESI.17066 / 2025/2026 / PR). The service now checks
-- (code, academic_year, smer); this index makes the database enforce the same rule so the
-- application check cannot be the only line of defence.
--
-- Deliberately NOT unique on code alone: a subject legitimately gets a new row every academic year,
-- and one subject can run on several smer values.
--
-- Verified 2026-07-30 against production (2 subjects, 0 collisions), so this applies cleanly there.
-- Run the de-duplication below FIRST on any environment that still has colliding rows, otherwise
-- the CREATE UNIQUE INDEX fails.

CREATE UNIQUE INDEX IF NOT EXISTS uq_subjects_code_year_smer
  ON subjects (code, academic_year, smer);

-- Drop the rule this replaces. `subjects_name_code_year_unique` on (name, code, academic_year) is
-- the old identity and exists on both prod and dev, but not in the Drizzle schema — so it would
-- otherwise survive forever and keep enforcing the wrong thing. Leaving it in place would also
-- block a legitimate rename: renaming a subject to a name already used for that code+year would
-- fail, even though the name no longer identifies a subject.
-- It is backed by a UNIQUE *constraint*, so DROP INDEX is refused; the constraint owns the index.
ALTER TABLE subjects DROP CONSTRAINT IF EXISTS subjects_name_code_year_unique;

-- ---------------------------------------------------------------------------
-- De-duplication helper (NOT run automatically — inspect before executing).
--
-- Lists any colliding groups. Resolving a collision means picking the row to KEEP (normally the
-- oldest / the one carrying the content), repointing child rows to it, then deleting the loser.
-- Child tables that reference subjects: sessions, decks, documents, materials, posts, forms,
-- quizzes, score_sheets, student_subjects, subject_assistants, office_hours_slots, ...
--
-- SELECT code, academic_year, smer, count(*) AS n,
--        string_agg(id::text, ',' ORDER BY id) AS ids,
--        string_agg(DISTINCT name, ' | ') AS names
--   FROM subjects
--  GROUP BY code, academic_year, smer
-- HAVING count(*) > 1;
-- ---------------------------------------------------------------------------
