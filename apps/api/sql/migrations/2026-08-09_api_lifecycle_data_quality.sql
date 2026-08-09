-- Institution API lifecycle + Data Quality Exception Center (backward-compatible MVP).
-- Apply once after the existing migrations. No existing integration payload/table is changed.

ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'api_contract_version_created';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'api_contract_version_updated';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'api_contract_change_created';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'api_change_subscription_updated';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'data_quality_run_started';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'data_quality_exception_updated';

CREATE TABLE IF NOT EXISTS api_contract_versions (
  id serial PRIMARY KEY,
  slug varchar(80) NOT NULL,
  version varchar(32) NOT NULL,
  status varchar(16) NOT NULL CHECK (status IN ('current', 'deprecated', 'sunset')),
  release_at timestamptz NOT NULL,
  deprecation_at timestamptz,
  sunset_at timestamptz,
  migration_url text,
  notes text,
  created_by integer NOT NULL,
  updated_by integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_api_contract_versions_slug_version UNIQUE (slug, version),
  CONSTRAINT api_contract_versions_dates CHECK (sunset_at IS NULL OR deprecation_at IS NULL OR sunset_at >= deprecation_at)
);
CREATE INDEX IF NOT EXISTS idx_api_contract_versions_status_release ON api_contract_versions(status, release_at);

CREATE TABLE IF NOT EXISTS api_contract_changes (
  id serial PRIMARY KEY,
  version_id integer NOT NULL REFERENCES api_contract_versions(id) ON DELETE CASCADE,
  path varchar(255) NOT NULL,
  field varchar(255),
  change_type varchar(16) NOT NULL CHECK (change_type IN ('added', 'changed', 'removed', 'deprecated')),
  breaking boolean NOT NULL DEFAULT false,
  summary text NOT NULL,
  migration_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_api_contract_changes_version ON api_contract_changes(version_id);

-- API keys issued before the prefix hardening keep their 10-character prefix. New keys use
-- 16 characters; the partial unique index protects new keys without invalidating old secrets
-- whose plaintext is intentionally not stored and therefore cannot be backfilled.
ALTER TABLE api_keys ALTER COLUMN "keyPrefix" TYPE varchar(16);
CREATE UNIQUE INDEX IF NOT EXISTS uq_api_keys_key_prefix_v2
  ON api_keys ("keyPrefix") WHERE length("keyPrefix") = 16;

CREATE TABLE IF NOT EXISTS api_change_subscriptions (
  id serial PRIMARY KEY,
  api_key_id integer NOT NULL REFERENCES api_keys(id) ON DELETE CASCADE,
  channel varchar(16) NOT NULL CHECK (channel IN ('in_app', 'email')),
  active boolean NOT NULL DEFAULT true,
  created_by integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_api_change_subscriptions_key_channel UNIQUE (api_key_id, channel)
);

CREATE TABLE IF NOT EXISTS data_quality_runs (
  id serial PRIMARY KEY,
  university_id integer REFERENCES universities(id) ON DELETE CASCADE,
  faculty_id integer REFERENCES faculties(id) ON DELETE CASCADE,
  initiated_by integer NOT NULL,
  status varchar(16) NOT NULL CHECK (status IN ('running', 'completed', 'failed')),
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  summary jsonb NOT NULL DEFAULT '{"total":0,"critical":0,"high":0,"medium":0,"low":0}'::jsonb,
  error_code varchar(80),
  CONSTRAINT data_quality_runs_one_scope CHECK ((university_id IS NULL) <> (faculty_id IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_data_quality_runs_scope_started ON data_quality_runs(university_id, faculty_id, started_at);
CREATE INDEX IF NOT EXISTS idx_data_quality_runs_status ON data_quality_runs(status);

CREATE TABLE IF NOT EXISTS data_quality_exceptions (
  id serial PRIMARY KEY,
  run_id integer NOT NULL REFERENCES data_quality_runs(id) ON DELETE RESTRICT,
  university_id integer REFERENCES universities(id) ON DELETE CASCADE,
  faculty_id integer REFERENCES faculties(id) ON DELETE CASCADE,
  check_code varchar(80) NOT NULL,
  entity_type varchar(50) NOT NULL,
  entity_id integer,
  fingerprint varchar(64) NOT NULL UNIQUE,
  severity varchar(16) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  status varchar(16) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved', 'ignored', 'stale')),
  assignee_id integer,
  resolution_note text,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT data_quality_exceptions_one_scope CHECK ((university_id IS NULL) <> (faculty_id IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_data_quality_exceptions_scope_status ON data_quality_exceptions(university_id, faculty_id, status);
CREATE INDEX IF NOT EXISTS idx_data_quality_exceptions_run ON data_quality_exceptions(run_id);

-- Idempotent hardening for environments where the original table was already created by the
-- first version of this migration.
ALTER TABLE data_quality_exceptions DROP CONSTRAINT IF EXISTS data_quality_exceptions_status_check;
ALTER TABLE data_quality_exceptions ADD CONSTRAINT data_quality_exceptions_status_check
  CHECK (status IN ('open', 'acknowledged', 'resolved', 'ignored', 'stale'));
CREATE UNIQUE INDEX IF NOT EXISTS uq_data_quality_running_scope
  ON data_quality_runs (COALESCE(university_id, 0), COALESCE(faculty_id, 0))
  WHERE status = 'running';
