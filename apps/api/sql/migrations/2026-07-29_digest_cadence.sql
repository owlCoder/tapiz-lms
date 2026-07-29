-- ============================================================================
-- 2026-07-29_digest_cadence.sql  —  Proposal #71: user-configurable digest cadence
--
-- Additive and idempotent (`IF NOT EXISTS` throughout). Touches no existing row
-- except the deliberate backfill in section 3, which is what preserves current
-- behaviour on deploy. Safe to re-run.
--
-- WHY A NEW COLUMN INSTEAD OF REUSING THE BOOLEAN
-- -----------------------------------------------
-- Today opting into the digest is `assistants.weeklyDigestEmailEnabled BOOLEAN`.
-- A cadence is not a boolean: it is a three-state choice (off / daily / weekly),
-- and a fourth state is plausible later (monthly). Encoding that as a second
-- boolean ("dailyDigestEmailEnabled") would make the illegal state
-- daily=true AND weekly=true representable, and every reader would then need a
-- precedence rule. One `varchar` with a CHECK constraint makes the illegal state
-- unrepresentable instead.
--
-- WHY THE OLD BOOLEAN IS NOT DROPPED HERE
-- ---------------------------------------
-- Dropping it in the same migration that adds the replacement would make the
-- deploy order-sensitive: any old code still running mid-rollout (a warm Vercel
-- instance from the previous build) selects `weeklyDigestEmailEnabled` and would
-- start erroring. The column is left in place, still written by the API so the
-- two stay consistent, and can be dropped in a later, separate migration once no
-- deployed build reads it. This file is therefore safe to apply BEFORE the code.
-- ============================================================================

-- ── 1. Assistants: cadence for the staff digest ─────────────────────────────
-- Default 'off': matches `weeklyDigestEmailEnabled`'s own `DEFAULT false`, so a
-- newly created assistant is opted out exactly as they are today. Opting in is a
-- deliberate act, never a default — see section 3 for existing rows.
ALTER TABLE assistants
  ADD COLUMN IF NOT EXISTS "digestCadence" VARCHAR(10) NOT NULL DEFAULT 'off';

-- ── 2. Students: same preference, new audience ──────────────────────────────
-- Students have never received a digest, so 'off' is both the default and the
-- correct value for every existing row. There is deliberately no backfill here:
-- silently enrolling an entire student body into a recurring email is exactly the
-- kind of unsolicited send that trains people to mute the channel (and, under
-- GDPR/CAN-SPAM reasoning, a periodic summary is not safely "transactional" — it
-- is opted into, not contractually necessary). Students opt in from settings.
ALTER TABLE students
  ADD COLUMN IF NOT EXISTS "digestCadence" VARCHAR(10) NOT NULL DEFAULT 'off';

-- ── 3. Backfill: nobody's current behaviour changes on deploy ───────────────
-- The one and only rule for this migration: an assistant who is opted into the
-- weekly digest today must keep receiving it weekly, with no action on their part.
-- Guarded by `= 'off'` so re-running after someone has since chosen 'daily' does
-- not stomp their choice back to 'weekly'.
UPDATE assistants
   SET "digestCadence" = 'weekly'
 WHERE "weeklyDigestEmailEnabled" = TRUE
   AND "digestCadence" = 'off';

-- ── 4. Constrain the domain ─────────────────────────────────────────────────
-- Added AFTER the backfill so the UPDATE above can never trip it. Zod validates
-- the same three values at the API edge; this is the backstop for anything that
-- reaches the table another way (manual SQL, a future import path).
-- `NOT VALID` is not used: the table is small and the backfill guarantees every
-- existing row already satisfies the predicate.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_assistants_digest_cadence'
  ) THEN
    ALTER TABLE assistants
      ADD CONSTRAINT chk_assistants_digest_cadence
      CHECK ("digestCadence" IN ('off', 'daily', 'weekly'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_students_digest_cadence'
  ) THEN
    ALTER TABLE students
      ADD CONSTRAINT chk_students_digest_cadence
      CHECK ("digestCadence" IN ('off', 'daily', 'weekly'));
  END IF;
END $$;

-- ── 5. Recipient-lookup indexes ─────────────────────────────────────────────
-- The digest cron's only query is "active rows whose cadence = $1", ordered by id.
-- Partial indexes (excluding 'off') because the overwhelming majority of rows are
-- opted out and are pure dead weight in a full index. `id` is a trailing index
-- column so the cron's deterministic `ORDER BY id` — which is what makes a
-- recipient-capped run reproducible rather than arbitrary — is served by the index
-- and does not need a sort.
CREATE INDEX IF NOT EXISTS idx_assistants_digest_cadence
  ON assistants ("digestCadence", "isActive", id)
  WHERE "digestCadence" <> 'off';

CREATE INDEX IF NOT EXISTS idx_students_digest_cadence
  ON students ("digestCadence", "isActive", id)
  WHERE "digestCadence" <> 'off';
