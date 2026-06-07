-- ══════════════════════════════════════════════════════════════
-- pg_cron cleanup jobs
-- Requires: pg_cron extension enabled on Aiven (Services → Extensions → pg_cron)
-- All jobs run at ~3:00 CET (01:00–02:00 UTC, low-traffic window).
-- cron.schedule() is idempotent by job name — safe to re-run.
-- ══════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS pg_cron;

-- 1. Uptime check records older than 30 days
SELECT cron.schedule(
  'cleanup-uptime-checks',
  '0 1 * * *',
  $$DELETE FROM uptime_checks WHERE checked_at < NOW() - INTERVAL '30 days'$$
);

-- 2. Notifications + reads older than 30 days (notification_reads cascade-deleted)
SELECT cron.schedule(
  'cleanup-notifications',
  '5 1 * * *',
  $$DELETE FROM notifications WHERE "createdAt" < NOW() - INTERVAL '30 days'$$
);

-- 3. Audit logs older than 90 days
SELECT cron.schedule(
  'cleanup-audit-logs',
  '10 1 * * *',
  $$DELETE FROM audit_logs WHERE created_at < NOW() - INTERVAL '90 days'$$
);

-- 4. Activity logs older than 90 days
SELECT cron.schedule(
  'cleanup-activity-logs',
  '12 1 * * *',
  $$DELETE FROM activity_logs WHERE created_at < NOW() - INTERVAL '90 days'$$
);

-- 5. Abandoned (never submitted) quiz attempts older than 7 days
SELECT cron.schedule(
  'cleanup-abandoned-attempts',
  '15 1 * * *',
  $$DELETE FROM quiz_attempts
    WHERE "submittedAt" IS NULL
      AND "startedAt" < NOW() - INTERVAL '7 days'$$
);

-- 6. Null out draftAnswers on submitted attempts — data is in attempt_answers, draft is waste
SELECT cron.schedule(
  'nullify-draft-answers',
  '20 1 * * *',
  $$UPDATE quiz_attempts
    SET "draftAnswers" = NULL
    WHERE "submittedAt" IS NOT NULL
      AND "draftAnswers" IS NOT NULL$$
);

-- 7. After 90 days keep score history, but remove per-question resolution details
SELECT cron.schedule(
  'cleanup-old-attempt-answers',
  '25 1 * * *',
  $$DELETE FROM attempt_answers
    WHERE attempt_id IN (
      SELECT id
      FROM quiz_attempts
      WHERE "submittedAt" IS NOT NULL
        AND "submittedAt" < NOW() - INTERVAL '90 days'
    )$$
);

SELECT cron.schedule(
  'redact-old-attempt-payload',
  '26 1 * * *',
  $$UPDATE quiz_attempts
    SET
      "questionOrder" = '[]'::jsonb,
      "optionOrders" = '{}'::jsonb,
      "draftAnswers" = NULL
    WHERE "submittedAt" IS NOT NULL
      AND "submittedAt" < NOW() - INTERVAL '90 days'$$
);

-- 8. Remove score sheet version history only for sheets whose entire history
-- is older than 30 days. This is conservative on purpose: versions can be
-- stored as diffs via parentVersionId, so deleting only some old rows could
-- break reconstruction for newer versions.
SELECT cron.schedule(
  'cleanup-stale-sheet-versions',
  '30 1 * * *',
  $$DELETE FROM sheet_versions sv
    WHERE sv.sheet_id IN (
      SELECT sheet_id
      FROM sheet_versions
      GROUP BY sheet_id
      HAVING MAX("createdAt") < NOW() - INTERVAL '30 days'
    )$$
);

-- License expiry cron entry (requires pg_cron in production) runs hourly.
-- The API endpoint is also exposed as POST /api/admin/licenses/expire-due for GitHub Actions/Vercel cron.
-- SELECT cron.schedule('tapiz-license-expire-hourly', '0 * * * *', $$
--   UPDATE licenses SET status='expired', updated_at=now()
--   WHERE status='active' AND expires_at IS NOT NULL AND expires_at <= now();
-- $$);
