-- Data Quality Auto-Remediation MVP.
-- Forward-only and additive. Apply only after the API build that understands these tables is ready.

ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'data_quality_remediation_created';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'data_quality_remediation_approved';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'data_quality_remediation_applied';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'data_quality_remediation_rolled_back';

CREATE TABLE IF NOT EXISTS data_quality_remediation_runs (
  id serial PRIMARY KEY,
  university_id integer REFERENCES universities(id) ON DELETE CASCADE,
  faculty_id integer REFERENCES faculties(id) ON DELETE CASCADE,
  created_by integer NOT NULL,
  approved_by integer,
  action_code varchar(80) NOT NULL,
  rule_version varchar(32) NOT NULL,
  status varchar(24) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'approved', 'applying', 'completed', 'partial_failed', 'failed', 'rolled_back')),
  item_count integer NOT NULL DEFAULT 0,
  success_count integer NOT NULL DEFAULT 0,
  failure_count integer NOT NULL DEFAULT 0,
  idempotency_key varchar(128) NOT NULL,
  request_hash varchar(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz,
  completed_at timestamptz,
  lease_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  error_code varchar(80),
  CONSTRAINT data_quality_remediation_runs_one_scope CHECK ((university_id IS NULL) <> (faculty_id IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_dq_remediation_scope_idempotency
  ON data_quality_remediation_runs(COALESCE(university_id, 0), COALESCE(faculty_id, 0), idempotency_key);
CREATE INDEX IF NOT EXISTS idx_dq_remediation_runs_scope_created
  ON data_quality_remediation_runs(university_id, faculty_id, created_at);
CREATE INDEX IF NOT EXISTS idx_dq_remediation_runs_status
  ON data_quality_remediation_runs(status);

CREATE TABLE IF NOT EXISTS data_quality_remediation_items (
  id serial PRIMARY KEY,
  run_id integer NOT NULL REFERENCES data_quality_remediation_runs(id) ON DELETE CASCADE,
  exception_id integer NOT NULL REFERENCES data_quality_exceptions(id) ON DELETE RESTRICT,
  action_code varchar(80) NOT NULL,
  status varchar(16) NOT NULL DEFAULT 'preview'
    CHECK (status IN ('preview', 'applied', 'failed', 'rolled_back', 'skipped')),
  before_snapshot jsonb NOT NULL,
  after_snapshot jsonb NOT NULL,
  precondition_hash varchar(64) NOT NULL,
  applied_at timestamptz,
  rolled_back_at timestamptz,
  error_code varchar(80),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_dq_remediation_items_run_exception UNIQUE (run_id, exception_id)
);
CREATE INDEX IF NOT EXISTS idx_dq_remediation_items_run_status
  ON data_quality_remediation_items(run_id, status);
CREATE INDEX IF NOT EXISTS idx_dq_remediation_items_exception
  ON data_quality_remediation_items(exception_id);
CREATE INDEX IF NOT EXISTS idx_dq_remediation_runs_status_lease
  ON data_quality_remediation_runs(status, lease_until);
