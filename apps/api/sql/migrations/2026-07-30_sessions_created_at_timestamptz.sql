-- 2026-07-30 — sessions."createdAt" becomes TIMESTAMPTZ (fixes the heatmap's hour buckets)
--
-- WHY
-- ---
-- The Drizzle schema has always declared this column `timestamp("createdAt", { withTimezone: true })`,
-- but the physical column is `timestamp without time zone`. Nothing noticed while it was only ever
-- read back as an instant. The attendance heatmap (#14) made it matter, because it is the first
-- code to do timezone arithmetic on it:
--
--     EXTRACT(HOUR FROM (se."createdAt" AT TIME ZONE 'Europe/Belgrade'))
--
-- `AT TIME ZONE` means two OPPOSITE things depending on the operand's type:
--   * on `timestamptz` it CONVERTS an instant INTO the named zone   <- what the heatmap wants
--   * on `timestamp`   it INTERPRETS a naive wall time AS the named zone and converts it AWAY
--
-- The rows were written by node-postgres in the session timezone (`SHOW timezone` = GMT/UTC on
-- Aiven), so the stored wall time is already the local time we want to bucket by. Applying
-- `AT TIME ZONE` to it therefore shifted every row by the UTC offset instead of leaving it alone.
--
-- Measured on the dev database before this migration, a session stored `2026-07-29 10:03:53` was
-- reported by the shipped query in hour 8 — a two-hour error on every row, three in winter. The
-- whole point of that heatmap is which hour of the week attendance is weak, so a uniform two-hour
-- shift silently moves the answer into the wrong slot.
--
-- WHY CONVERT THE COLUMN RATHER THAN PATCH THE QUERY
-- --------------------------------------------------
-- Patching the SQL (wrapping in `AT TIME ZONE 'UTC'` first) would make the query correct against a
-- column type that still contradicts the schema Drizzle believes in, and would break the moment
-- anyone "fixed" the type later. The declared type is also the RIGHT type: these are instants, the
-- new `lastOpenedAt` beside it is already `timestamptz`, and the newer tables
-- (`refresh_tokens`, `login_events`) all use it. This converges the physical column on what the
-- code already assumes, which then makes both `AT TIME ZONE` uses correct without touching them.
--
-- WHY `AT TIME ZONE 'Europe/Belgrade'` IN THE `USING` CLAUSE
-- ---------------------------------------------------------
-- The `USING` clause has to answer "what instant did this naive wall time mean?". Verified on dev:
--   * `USING ts AT TIME ZONE 'UTC'`             -> 10:03 reads back as hour 12. WRONG (double shift)
--   * `USING ts AT TIME ZONE 'Europe/Belgrade'` -> 10:03 reads back as hour 10. CORRECT
-- The second is right because the values are local wall times; reinterpreting them in the display
-- zone is exactly the identity that makes the post-migration bucket equal the stored wall clock.
-- Postgres resolves DST per row from the tz database, so summer rows shift by 2h and winter rows by
-- 1h — a blanket `- interval '2 hours'` would corrupt the winter half of the year.
--
-- IDEMPOTENCE / SAFETY
-- --------------------
--   * Guarded by a catalog check, so re-running it (or running it on an environment already
--     converted via `drizzle-kit push`) is a no-op rather than a second shift. Running this twice
--     WITHOUT that guard would move every row again, so do not remove it.
--   * ALTER TYPE rewrites the table and takes an ACCESS EXCLUSIVE lock: `sessions` is blocked for
--     the duration. The table is small (tens of rows per faculty; 40 on dev) so this is
--     milliseconds, but it is a rewrite, not a catalog-only change like adding `lastOpenedAt`.
--   * `idx_sessions_subject_created_at` is rebuilt automatically by the rewrite.
--   * ORDERING vs THE DEPLOY: apply this BEFORE or TOGETHER WITH the deploy. Until it is applied,
--     the heatmap reports shifted hours; after it, the same query is correct with no code change.
--   * Data is converted, never deleted. Every row keeps the same wall-clock reading it had.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'sessions'
      AND column_name = 'createdAt' AND data_type = 'timestamp without time zone'
  ) THEN
    ALTER TABLE sessions
      ALTER COLUMN "createdAt" TYPE TIMESTAMPTZ
      USING "createdAt" AT TIME ZONE 'Europe/Belgrade';
  END IF;
END $$;

-- Verification — expect 'timestamp with time zone':
--   SELECT data_type FROM information_schema.columns
--   WHERE table_name = 'sessions' AND column_name = 'createdAt';
--
-- Expect the bucketed hour to equal the local wall-clock hour people actually taught at:
--   SELECT "createdAt" AT TIME ZONE 'Europe/Belgrade' AS local_ts,
--          EXTRACT(HOUR FROM ("createdAt" AT TIME ZONE 'Europe/Belgrade')) AS bucket_hour
--   FROM sessions ORDER BY "createdAt" DESC LIMIT 5;
--
-- NOTE: `subjects."createdAt"` and `attendances."recordedAt"` carry the same drift but are NOT
-- converted here. No code does timezone arithmetic on them, so converting them would be an
-- unrelated table rewrite (`attendances` is the largest table in the schema) for no behaviour
-- change. Convert them only alongside a reader that actually needs it.
