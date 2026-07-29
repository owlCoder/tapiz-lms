-- 2026-07-29_quiz_team_windows.sql
--
-- Proposal #52 — "Quiz availability windows by student group".
--
-- WHAT
-- ----
-- Adds ONE table, `quiz_team_windows`, holding a per-team override of a quiz's availability
-- window. A quiz already has a single global window (`quizzes.opensAt` / `quizzes.closesAt`,
-- indexed by `idx_quizzes_opens_closes`). This table does not replace that; it layers on top of
-- it so two lab groups can sit the same quiz at different times.
--
-- WHY `project_teams` AND NOT `student_groups`
-- --------------------------------------------
-- There are two group concepts in this schema and only one of them exists in production:
--
--   * `project_teams` / `project_team_members` (team.schema.ts) — subject-scoped groups that
--     assistants already create and populate (including the "randomize into teams" flow). These
--     ARE applied to production and in active use.
--
--   * `student_groups` (timetable.schema.ts) — timetable cohorts. This is one of the 13
--     timetable / rooms / resource-booking tables that are DELIBERATELY not applied to
--     production while the timetable feature is disabled in the UI (see apps/api/CLAUDE.md and
--     sql/migrations/2026-07-26_timetable_deferred.sql, which stays unapplied on purpose).
--
-- Keying the override on `student_groups` would have produced a feature that typechecks, tests
-- green, and is dead on production, because there would be no groups to attach a window to and
-- the FK target table would not even exist. So the override is keyed on `project_teams`.
--
-- WHY A SEPARATE TABLE RATHER THAN COLUMNS ON `project_teams`
-- -----------------------------------------------------------
-- The override is a property of the (quiz, team) pair, not of the team. A team sits many quizzes
-- and each may have its own window, so columns on `project_teams` could hold only one.
--
-- WHY BOTH BOUNDS LIVE IN ONE ROW
-- -------------------------------
-- `opensAt` and `closesAt` are nullable here for the same reason they are nullable on `quizzes`
-- (an open-ended bound), but they are read and written as a PAIR: an override row fully replaces
-- the global window for that team rather than patching one bound and inheriting the other. This
-- is a deliberate divergence from Moodle, which merges group overrides field-by-field taking the
-- most lenient value per field, and can therefore produce an effective window that appears in no
-- override the teacher actually wrote. Canvas's coarser "one override card wins" model is the one
-- followed here, because the assistant-facing promise is "what you see on the team's row is
-- exactly what that team gets". See QuizAvailabilityService for the resolution rule in code.
--
-- SAFETY
-- ------
-- Additive and `IF NOT EXISTS` throughout: it creates one new table and its indexes, touches no
-- existing table, and changes no existing row. Re-running it is a no-op. Quizzes with no override
-- rows behave exactly as they do today, so applying this migration ahead of the code that uses it
-- is harmless, and applying the code ahead of the migration would break the resolver's SELECT —
-- so apply this file before or with the deploy.

CREATE TABLE IF NOT EXISTS quiz_team_windows (
  id          serial PRIMARY KEY,
  -- ON DELETE CASCADE: deleting a quiz or a team must not leave an orphaned window that would
  -- silently reattach if the id were ever reused.
  quiz_id     integer NOT NULL REFERENCES quizzes(id)       ON DELETE CASCADE,
  team_id     integer NOT NULL REFERENCES project_teams(id) ON DELETE CASCADE,
  -- Nullable = open-ended bound, mirroring quizzes.opensAt / quizzes.closesAt. A row with both
  -- NULL is a deliberate "this team has no time restriction", which is why the resolver keys off
  -- the presence of the ROW, not the presence of the timestamps.
  "opensAt"   timestamptz,
  "closesAt"  timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

-- One window per (quiz, team). This is the upsert conflict target, which is what makes
-- "set this team's window" idempotent and free of a read-then-write race between two assistants
-- editing the same quiz.
CREATE UNIQUE INDEX IF NOT EXISTS uq_quiz_team_windows_quiz_team
  ON quiz_team_windows (quiz_id, team_id);

-- Hot path: quiz start resolves a student's effective window with a single query that joins
-- project_team_members -> quiz_team_windows filtered by quiz_id. Kept as its own index (rather
-- than relying on the unique index above) so the assistant-facing "list all windows for a quiz"
-- read is also covered.
CREATE INDEX IF NOT EXISTS idx_quiz_team_windows_quiz
  ON quiz_team_windows (quiz_id);

-- Supports the cascade on team deletion and any future "which quizzes does this team have a
-- custom window for" read.
CREATE INDEX IF NOT EXISTS idx_quiz_team_windows_team
  ON quiz_team_windows (team_id);
