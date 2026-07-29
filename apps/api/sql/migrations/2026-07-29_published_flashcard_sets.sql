-- 2026-07-29_published_flashcard_sets.sql
--
-- Proposal #54: assistant-curated flashcards published to a subject's students.
--
-- WHY TWO NEW TABLES INSTEAD OF EXTENDING `flashcard_sets`
-- --------------------------------------------------------
-- The obvious shape is to let `flashcard_sets` be owned by either principal: make
-- `student_id` nullable, add `assistant_id`, and add a CHECK enforcing exactly one owner.
-- That was rejected, for reasons that are about authorization rather than schema taste:
--
--   1. `flashcard_sets.student_id` is NOT NULL today. Dropping that is NOT an additive
--      change -- it permanently weakens a constraint that currently makes "a set with no
--      student owner" unrepresentable. Every existing query that reads `student_id` would
--      have to start reasoning about NULL.
--   2. All 11 existing flashcard contracts are `roles: ["student"]`, and `FlashcardService`
--      has exactly one gate: `isOwner(setId, studentId)`. Sharing the table means every one
--      of those 11 routes becomes dual-role and every gate becomes "which kind of owner is
--      this, and is this caller allowed to mutate or only read?". That is a large, subtle
--      rewrite of the one authorization rule that currently protects private student data.
--   3. Question banks expose correct answers. `QuestionBankService.assertOwnsBank` exists
--      specifically to stop pre-exam exfiltration, so anything derived from a bank must be
--      readable by students ONLY where an assistant deliberately pushed it.
--
-- Separate tables make the bad states unrepresentable instead of merely forbidden:
-- students physically cannot reach `published_flashcard_sets` mutations (assistant-only
-- contracts) and assistants physically cannot reach `flashcard_sets` (student-only
-- contracts, untouched by this migration). There is no row that both roles can address, so
-- there is no ownership branch to get wrong.
--
-- ADDITIVITY
-- ----------
-- Strictly additive. Two new tables and their indexes, `IF NOT EXISTS` throughout, safe to
-- re-run. No existing table is altered, no column changes nullability, and no existing row
-- is touched or re-interpreted. `flashcard_sets` and `flashcards` are byte-identical after
-- this runs, so every existing student flashcard query behaves exactly as it does today.
--
-- NOTE ON DENORMALIZED CARD TEXT
-- ------------------------------
-- `published_flashcards` stores question/answer as text rather than referencing
-- `questions.id`. This is deliberate: publishing is a SNAPSHOT, not a live view. If it were
-- a reference, editing a bank question would silently rewrite what students already study,
-- and -- worse -- deleting the bank would decide, via ON DELETE, whether students keep or
-- lose their material. A snapshot means the assistant's published answer key stays exactly
-- what they reviewed at publish time, and a bank's lifecycle cannot reach student-visible
-- data at all.

-- Assistant-owned, subject-scoped collection of curated cards.
CREATE TABLE IF NOT EXISTS published_flashcard_sets (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(200) NOT NULL,
  -- Students see a published set because they are enrolled in this subject. The read gate
  -- is enrollment on this column and nothing else.
  subject_id   INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  -- The single mutating owner. NOT NULL: an ownerless published set would be a set nobody
  -- can retract, which is the one thing this feature must never produce.
  assistant_id INTEGER NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  -- Draft by default. Nothing reaches a student until the owning assistant flips this, which
  -- is the entire point of the "explicit push" design.
  published_at TIMESTAMPTZ,
  "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- The student read path: "published sets for a subject I am enrolled in".
CREATE INDEX IF NOT EXISTS idx_published_flashcard_sets_subject
  ON published_flashcard_sets (subject_id);

-- The assistant management path: "sets I own".
CREATE INDEX IF NOT EXISTS idx_published_flashcard_sets_assistant
  ON published_flashcard_sets (assistant_id);

-- Snapshotted card text. See the note above on why this is not a FK to `questions`.
CREATE TABLE IF NOT EXISTS published_flashcards (
  id          SERIAL PRIMARY KEY,
  set_id      INTEGER NOT NULL REFERENCES published_flashcard_sets(id) ON DELETE CASCADE,
  question    TEXT NOT NULL,
  answer      TEXT NOT NULL,
  position    INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_published_flashcards_set
  ON published_flashcards (set_id);
