-- 2026-07-30 — session re-open timestamp (sessions."lastOpenedAt")
--
-- WHY
-- ---
-- The attendance heatmap (#14) buckets each session by weekday and hour to show when
-- attendance is structurally weak. It had no "when did this class happen" column to
-- read, so it used `sessions."createdAt"`.
--
-- That is wrong for any re-opened session. `uq_sessions_subject_assistant_number_type`
-- keys a session on (subject_id, assistant_id, sessionNumber, sessionType) with NO date
-- component, and `SessionBaseService.generateQR` deliberately REUSES the matching row
-- when one exists (it re-issues the token and flips isActive rather than inserting).
-- `createdAt` therefore keeps pointing at the FIRST time that numbered session was
-- opened, however many weeks earlier.
--
-- Concrete failure: an assistant opens "Vežbe 3" on Monday at 10:00, then re-opens the
-- same numbered session on Thursday at 18:00 for a make-up group. Both classes are
-- filed under Monday 10:00. The Thursday evening slot — exactly the kind of badly
-- attended off-timetable slot the heatmap exists to surface — is invisible, and the
-- Monday cell reports twice the sessions it actually held, deflating its rate.
--
-- WHY A SECOND COLUMN AND NOT A `createdAt` OVERWRITE
-- --------------------------------------------------
-- `createdAt` still answers a real and different question ("when did this session first
-- exist"), and it is a `defaultNow()` audit column that nothing should be mutating.
-- Overwriting it on re-open would also silently rewrite history for anything else that
-- reads it. Two columns keep both facts.
--
-- WHY NULLABLE WITH NO BACKFILL
-- -----------------------------
-- For a session opened exactly once, `lastOpenedAt` and `createdAt` are the same instant,
-- so readers `COALESCE(se."lastOpenedAt", se."createdAt")` and every pre-existing row keeps
-- bucketing precisely where it does today. A backfill (`SET "lastOpenedAt" = "createdAt"`)
-- would be a full-table UPDATE that changes no query result — cost with no benefit. NULL
-- also stays honest: it means "never re-opened since this column existed", which is not the
-- same claim as "re-opened at createdAt".
--
-- WHY AN INDEX
-- ------------
-- The heatmap filters on (subject_id, open timestamp >= academic-year start). The existing
-- `idx_sessions_subject_created_at` no longer covers that predicate now that the filter is
-- on the COALESCE, so its counterpart is added. Kept as a plain b-tree on
-- (subject_id, "lastOpenedAt") rather than an expression index on the COALESCE: the heatmap
-- is a cold reporting path, the table is small per subject, and an expression index would
-- have to be kept in step with the exact COALESCE spelling in SQL.
--
-- SAFE TO RUN ON A LIVE DATABASE
-- ------------------------------
--   * ADD COLUMN with no DEFAULT and no NOT NULL is catalog-only in PostgreSQL 11+ — no
--     heap rewrite, no scan of existing rows.
--   * Existing rows read back as NULL, which every reader already COALESCEs to `createdAt`.
--   * IF NOT EXISTS on both statements makes this idempotent (dev is already synced via
--     drizzle-kit push, so re-running it there is a no-op).
--   * No data is read, moved or deleted.
--   * ORDERING vs THE DEPLOY: apply this BEFORE or TOGETHER WITH the deploy, never after.
--     `SessionBaseRepository`'s row mapper selects the whole `sessions` row and `save()`
--     now writes `lastOpenedAt`, so on the new code against the old schema every session
--     read and every QR generation would fail with "column does not exist". Applying it
--     early is harmless: nothing writes or reads the column until the new code ships.
--   * CREATE INDEX (without CONCURRENTLY) takes a brief SHARE lock that blocks writes to
--     `sessions` for the duration. On this table's size that is milliseconds; if it is ever
--     run against a far larger table, switch to CREATE INDEX CONCURRENTLY outside a
--     transaction.

ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS "lastOpenedAt" TIMESTAMPTZ;

COMMENT ON COLUMN sessions."lastOpenedAt" IS
  'When this session''s QR was last opened — the "when class happened" signal used by the attendance heatmap. NULL = never re-opened since this column was added; readers COALESCE to "createdAt". Distinct from "createdAt" because the sessions unique key has no date component, so re-opening a numbered session reuses the row.';

CREATE INDEX IF NOT EXISTS idx_sessions_subject_last_opened
  ON sessions (subject_id, "lastOpenedAt");

-- Verification (expects lastOpenedAt, timestamp with time zone, is_nullable = YES, no default):
--   SELECT column_name, data_type, is_nullable, column_default
--   FROM information_schema.columns
--   WHERE table_name = 'sessions' AND column_name = 'lastOpenedAt';
--
-- Expect the index to exist:
--   SELECT indexname FROM pg_indexes
--   WHERE tablename = 'sessions' AND indexname = 'idx_sessions_subject_last_opened';
--
-- Expect every row NULL immediately after applying (nothing has been re-opened yet):
--   SELECT count(*) FROM sessions WHERE "lastOpenedAt" IS NOT NULL;
--
-- After the deploy, newly opened sessions must carry it (expect > 0 once QRs are generated):
--   SELECT count(*) FROM sessions WHERE "lastOpenedAt" IS NOT NULL;
