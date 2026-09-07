-- One-time setup for VPS PostgreSQL when it becomes the season's logical
-- replication publisher for the Aiven warm-replica subscription.
--
-- Run this against the real VPS PostgreSQL only as part of a reviewed
-- RUNBOOK-SEASON-START.md execution. Not run by any automated task.
--
-- Preconditions this script assumes but does not itself verify:
--   1. wal_level=logical is active on this server (docker-compose.yml's
--      postgres command block sets this) — verify with:
--        SHOW wal_level;
--      before proceeding; if it still says "replica" or "minimal", the server
--      needs a restart after the config change before this script can work.
--   2. See README.md's "Publication scope" section for the audit this
--      FOR ALL TABLES scope assumes (no TRUNCATE usage, no unlogged tables,
--      every table has a usable replica identity).

-- Verify wal_level is actually logical before proceeding.
-- (Run manually and confirm the result — this script does not fail closed
-- automatically if it is wrong, since changing wal_level requires a restart
-- this script cannot perform.)
-- SHOW wal_level;

-- Dedicated publication for the seasonal VPS -> Aiven subscription. FOR ALL
-- TABLES covers the public schema; billing/cron schemas are handled
-- separately per README.md's "Publication scope" note — do not assume this
-- single publication covers everything without re-checking that section.
DROP PUBLICATION IF EXISTS tapiz_vps_publication;
CREATE PUBLICATION tapiz_vps_publication FOR ALL TABLES;

-- Dedicated replication role. Real password/credential must be generated at
-- activation time and never committed to this repository. Least privilege:
-- LOGIN + REPLICATION only — no superuser, no broader table grants than
-- SELECT (logical replication's protocol-level requirement), since the
-- publication itself (not table-level GRANT SELECT) is what controls which
-- tables are actually sent to the subscriber.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tapiz_replicator') THEN
    CREATE ROLE tapiz_replicator WITH LOGIN REPLICATION PASSWORD 'CHANGE_ME_AT_ACTIVATION_TIME';
  END IF;
END
$$;

-- Verify the publication was created and covers the expected table count.
-- SELECT COUNT(*) FROM pg_publication_tables WHERE pubname = 'tapiz_vps_publication';
