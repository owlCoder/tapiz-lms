-- Tapiz Storage v2 — initial schema.
-- Generated to match drizzle-kit output shape, but hand-verified against
-- planstorage.md section 9. Run via `npm run db:push` (drizzle-kit push) for
-- local dev, or applied once against Neon for production.

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS pgcrypto; -- gen_random_uuid()

CREATE TABLE IF NOT EXISTS storage_providers (
  id              text PRIMARY KEY,
  kind            text NOT NULL,
  endpoint        text,
  region          text,
  bucket          text,
  credentials_ref text NOT NULL,
  is_default      boolean NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS buckets (
  id          text PRIMARY KEY,
  provider_id text NOT NULL REFERENCES storage_providers(id),
  name        text NOT NULL,
  purpose     text
);

CREATE TABLE IF NOT EXISTS objects (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id   text NOT NULL REFERENCES storage_providers(id),
  bucket_id     text REFERENCES buckets(id),
  storage_key   text NOT NULL,
  sha256        text NOT NULL,
  size_bytes    bigint NOT NULL,
  ref_count     integer NOT NULL DEFAULT 1,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider_id, sha256)
);

CREATE TABLE IF NOT EXISTS files (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope         text NOT NULL,
  folder_path   text NOT NULL DEFAULT '',
  name          text NOT NULL,
  mime_type     text NOT NULL,
  size_bytes    bigint NOT NULL,
  visibility    text NOT NULL DEFAULT 'private',
  current_version_id uuid,
  scan_status   text NOT NULL DEFAULT 'pending',
  metadata      jsonb NOT NULL DEFAULT '{}',
  created_by    text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  deleted_at    timestamptz,
  purge_after   timestamptz
);
DROP INDEX IF EXISTS files_scope_folder_idx;
CREATE INDEX files_scope_folder_idx ON files (scope, folder_path) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS files_name_trgm_idx ON files USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS files_metadata_idx ON files USING gin (metadata);

CREATE TABLE IF NOT EXISTS file_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id uuid NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  object_id uuid NOT NULL REFERENCES objects(id),
  version_no integer NOT NULL,
  size_bytes bigint NOT NULL,
  sha256 text NOT NULL,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (file_id, version_no)
);

CREATE TABLE IF NOT EXISTS file_tags (
  file_id uuid NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  tag text NOT NULL,
  PRIMARY KEY (file_id, tag)
);
CREATE INDEX IF NOT EXISTS file_tags_tag_idx ON file_tags (tag);

CREATE TABLE IF NOT EXISTS file_type_policies (
  scope_prefix  text PRIMARY KEY,
  allowed_ext   text[] NOT NULL,
  allowed_mime  text[] NOT NULL,
  set_by        text NOT NULL,
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS quotas (
  scope text PRIMARY KEY,
  limit_bytes bigint NOT NULL,
  soft_threshold_pct smallint NOT NULL DEFAULT 80,
  set_by text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS storage_usage (
  scope text PRIMARY KEY,
  used_bytes bigint NOT NULL DEFAULT 0,
  file_count bigint NOT NULL DEFAULT 0,
  reconciled_at timestamptz
);

CREATE TABLE IF NOT EXISTS audit_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ts timestamptz NOT NULL DEFAULT now(),
  actor text NOT NULL,
  action text NOT NULL,
  scope text,
  file_id uuid,
  detail jsonb NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS audit_scope_ts_idx ON audit_log (scope, ts DESC);

CREATE TABLE IF NOT EXISTS lifecycle_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope_prefix text NOT NULL,
  rule jsonb NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS retention_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope_prefix text NOT NULL,
  min_retain_days integer,
  legal_hold boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz
);

CREATE TABLE IF NOT EXISTS upload_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  declared_size bigint NOT NULL,
  declared_sha256 text,
  provider_id text NOT NULL,
  storage_key text NOT NULL,
  upload_id text,
  state text NOT NULL DEFAULT 'open',
  actor text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS jobs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind text NOT NULL,
  payload jsonb NOT NULL,
  state text NOT NULL DEFAULT 'queued',
  attempts int NOT NULL DEFAULT 0,
  run_after timestamptz NOT NULL DEFAULT now(),
  last_error text
);
