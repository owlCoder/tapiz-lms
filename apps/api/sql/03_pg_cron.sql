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

-- 3. Audit logs older than 14 days
SELECT cron.schedule(
  'cleanup-audit-logs',
  '10 1 * * *',
  $$DELETE FROM audit_logs WHERE created_at < NOW() - INTERVAL '14 days'$$
);

-- 4. Abandoned (never submitted) quiz attempts older than 7 days
SELECT cron.schedule(
  'cleanup-abandoned-attempts',
  '15 1 * * *',
  $$DELETE FROM quiz_attempts
    WHERE "submittedAt" IS NULL
      AND "startedAt" < NOW() - INTERVAL '7 days'$$
);

-- 5. Null out draftAnswers on submitted attempts — data is in attempt_answers, draft is waste
SELECT cron.schedule(
  'nullify-draft-answers',
  '20 1 * * *',
  $$UPDATE quiz_attempts
    SET "draftAnswers" = NULL
    WHERE "submittedAt" IS NOT NULL
      AND "draftAnswers" IS NOT NULL$$
);

-- 6. After 90 days keep score history, but remove per-question resolution details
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
