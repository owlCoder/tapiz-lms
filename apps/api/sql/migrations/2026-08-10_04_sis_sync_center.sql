-- SIS/ERP Sync Center MVP. Additive only; apply separately after review.
-- Credentials are encrypted by the API with AES-256-GCM before they reach this table.
CREATE TABLE IF NOT EXISTS sis_connectors (
  id SERIAL PRIMARY KEY,
  faculty_id INTEGER NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  provider VARCHAR(24) NOT NULL CHECK (provider IN ('csv', 'generic_rest')),
  base_url TEXT,
  endpoint_path VARCHAR(200) NOT NULL DEFAULT '/students',
  field_mapping JSONB NOT NULL DEFAULT '{}'::jsonb,
  schedule VARCHAR(80),
  credentials_ciphertext TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  cursor TEXT,
  last_test_at TIMESTAMPTZ,
  last_run_at TIMESTAMPTZ,
  last_error TEXT,
  created_by INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sis_connectors_faculty_active ON sis_connectors(faculty_id, is_active);

CREATE TABLE IF NOT EXISTS sis_entity_mappings (
  id SERIAL PRIMARY KEY,
  connector_id INTEGER NOT NULL REFERENCES sis_connectors(id) ON DELETE CASCADE,
  entity_type VARCHAR(16) NOT NULL CHECK (entity_type IN ('student', 'subject')),
  external_id VARCHAR(255) NOT NULL,
  local_id INTEGER NOT NULL,
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (connector_id, entity_type, external_id)
);
CREATE INDEX IF NOT EXISTS idx_sis_entity_mappings_connector_entity ON sis_entity_mappings(connector_id, entity_type);

CREATE TABLE IF NOT EXISTS sis_sync_runs (
  id SERIAL PRIMARY KEY,
  connector_id INTEGER NOT NULL REFERENCES sis_connectors(id) ON DELETE CASCADE,
  triggered_by INTEGER,
  mode VARCHAR(12) NOT NULL CHECK (mode IN ('preview', 'apply')),
  status VARCHAR(16) NOT NULL CHECK (status IN ('queued', 'running', 'completed', 'partial', 'failed')),
  cursor_before TEXT,
  cursor_after TEXT,
  counts JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sis_sync_runs_connector_created ON sis_sync_runs(connector_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_sis_sync_runs_active ON sis_sync_runs(connector_id) WHERE status IN ('queued', 'running');

CREATE TABLE IF NOT EXISTS sis_sync_items (
  id SERIAL PRIMARY KEY,
  run_id INTEGER NOT NULL REFERENCES sis_sync_runs(id) ON DELETE CASCADE,
  entity_type VARCHAR(16) NOT NULL CHECK (entity_type IN ('student', 'enrollment')),
  external_id VARCHAR(255) NOT NULL,
  action VARCHAR(16) NOT NULL CHECK (action IN ('create', 'update', 'enroll', 'skip', 'conflict', 'error')),
  local_id INTEGER,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sis_sync_items_run ON sis_sync_items(run_id);

CREATE TABLE IF NOT EXISTS sis_sync_conflicts (
  id SERIAL PRIMARY KEY,
  connector_id INTEGER NOT NULL REFERENCES sis_connectors(id) ON DELETE CASCADE,
  run_id INTEGER REFERENCES sis_sync_runs(id) ON DELETE SET NULL,
  entity_type VARCHAR(16) NOT NULL CHECK (entity_type IN ('student', 'enrollment')),
  external_id VARCHAR(255) NOT NULL,
  local_id INTEGER,
  reason VARCHAR(80) NOT NULL,
  incoming JSONB NOT NULL DEFAULT '{}'::jsonb,
  current JSONB,
  status VARCHAR(16) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'ignored')),
  resolved_by INTEGER,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sis_sync_conflicts_connector_status ON sis_sync_conflicts(connector_id, status, created_at DESC);
