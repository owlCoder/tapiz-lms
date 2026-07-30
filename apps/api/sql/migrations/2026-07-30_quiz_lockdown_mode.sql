-- 2026-07-30 — lockdown mode for quiz attempts (#41)
--
-- WHY
-- ---
-- A quiz can now be run in "lockdown mode": the attempt takes over the screen and any departure
-- from it (leaving fullscreen, hiding the tab, blurring the window) is recorded against the
-- attempt. The assistant sees a count and a short event list next to the score.
--
-- WHAT THIS DELIBERATELY DOES NOT DO
-- ----------------------------------
-- Nothing in the application branches on these values. The attempt is never auto-submitted, no
-- access is revoked, and no score is adjusted. A browser cannot distinguish cheating from an
-- incoming call, an OS notification, or a screen reader taking focus, so acting on the signal
-- automatically would punish the wrong students — most reliably the ones on cheap phones and
-- assistive tech. The columns exist so a human can interpret them; that is the whole design.
--
-- WHY A COUNTER AND A JSONB LIST, NOT AN EVENTS TABLE
-- --------------------------------------------------
-- One row per event would put an INSERT on the exam hot path — the moment when an entire class is
-- active at once — and a JOIN on every result view afterwards. The binding constraint is the
-- serverless connection budget (Aiven free tier, 20 connections; each warm Vercel instance holds a
-- pool of max 1), so the design keeps this to a single UPDATE on a row the attempt already owns.
-- The list is capped in `AttemptFocusService`, so the column cannot grow without bound even if a
-- client loops.
--
-- `focusLossCount` is stored rather than derived from `length(focusEvents)` precisely BECAUSE the
-- list is capped: the count stays truthful past the cap, and the list degrades to "the most recent
-- N" without taking the count down with it.
--
-- SAFE TO RUN ON A LIVE DATABASE
-- ------------------------------
--   * All three are ADD COLUMN with a constant DEFAULT. On PostgreSQL 11+ that is catalog-only:
--     no table rewrite and no scan, so existing rows are untouched and the lock is brief.
--   * NOT NULL is safe here for the same reason — the default supplies a value for every existing
--     row without writing to it.
--   * `lockdownMode` defaults to false, so every quiz that exists today keeps behaving exactly as
--     it does now. The feature is opt-in per quiz.
--   * IF NOT EXISTS on every statement makes the file idempotent.
--   * ORDERING vs THE DEPLOY: apply BEFORE or WITH the deploy. The quiz row mapper selects
--     `lockdownMode` and the attempt mapper selects both attempt columns, so the new code against
--     the old schema fails on every quiz read and every attempt start. Applying early is harmless:
--     nothing writes these until the new code ships.
--   * No data is read, moved, or deleted.

ALTER TABLE quizzes
  ADD COLUMN IF NOT EXISTS "lockdownMode" BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE quiz_attempts
  ADD COLUMN IF NOT EXISTS "focusLossCount" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE quiz_attempts
  ADD COLUMN IF NOT EXISTS "focusEvents" JSONB NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN quizzes."lockdownMode" IS
  'Run attempts fullscreen and record departures (#41). Advisory only: never auto-submits, never blocks.';

COMMENT ON COLUMN quiz_attempts."focusLossCount" IS
  'How many times the student left a lockdown attempt. Advisory signal for a human, not a verdict; nothing branches on it. Kept alongside "focusEvents" because that list is capped and this count is not.';

COMMENT ON COLUMN quiz_attempts."focusEvents" IS
  'Most recent focus-loss events as [{at, kind, awayMs}], newest last, capped in AttemptFocusService.';

-- Verification (expect boolean/integer/jsonb, all NOT NULL with defaults):
--   SELECT table_name, column_name, data_type, is_nullable, column_default
--   FROM information_schema.columns
--   WHERE (table_name = 'quizzes'       AND column_name = 'lockdownMode')
--      OR (table_name = 'quiz_attempts' AND column_name IN ('focusLossCount','focusEvents'))
--   ORDER BY table_name, column_name;
--
-- Expect every existing quiz to be opted out, i.e. 0:
--   SELECT count(*) FROM quizzes WHERE "lockdownMode";
--
-- Expect every existing attempt to start clean, i.e. 0:
--   SELECT count(*) FROM quiz_attempts WHERE "focusLossCount" <> 0;
