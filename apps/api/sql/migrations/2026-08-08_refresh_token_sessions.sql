-- Active sessions and devices: one opaque family id survives every refresh-token rotation.
-- No raw user agent, IP address, token body, JTI, or token hash is added to this table.
-- STRICTLY ADDITIVE: the backfill only fills missing metadata on existing rows; it never
-- deletes, revokes, or rewrites an existing credential value.
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '5min';

ALTER TABLE refresh_tokens ADD COLUMN IF NOT EXISTS family_id varchar(36);
ALTER TABLE refresh_tokens ADD COLUMN IF NOT EXISTS client_name varchar(120);
ALTER TABLE refresh_tokens ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;
ALTER TABLE refresh_tokens ADD COLUMN IF NOT EXISTS family_created_at timestamptz;

-- Existing rows predate families. `gen_random_uuid()` is available from the bootstrap extension;
-- it creates a new opaque identifier and never derives it from a token or its hash.
UPDATE refresh_tokens
SET family_id = gen_random_uuid()::text,
    last_seen_at = COALESCE(last_seen_at, created_at),
    family_created_at = COALESCE(family_created_at, created_at)
WHERE family_id IS NULL OR last_seen_at IS NULL OR family_created_at IS NULL;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM refresh_tokens
    WHERE family_id IS NULL OR last_seen_at IS NULL OR family_created_at IS NULL
  ) THEN
    RAISE EXCEPTION 'refresh-token session backfill incomplete; aborting before NOT NULL constraints';
  END IF;
END $$;

ALTER TABLE refresh_tokens ALTER COLUMN family_id SET NOT NULL;
ALTER TABLE refresh_tokens ALTER COLUMN last_seen_at SET NOT NULL;
ALTER TABLE refresh_tokens ALTER COLUMN family_created_at SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_family ON refresh_tokens (user_id, role, family_id);

COMMIT;
