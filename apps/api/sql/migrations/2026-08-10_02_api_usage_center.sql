-- API Usage & Soft Quota Center (forward-only)
-- Apply after 2026-08-09_api_lifecycle_data_quality.sql.
-- This migration only adds aggregate telemetry and quota metadata. It never stores
-- request bodies, query parameters, authorization headers, or other PII.

CREATE TABLE IF NOT EXISTS api_usage_hourly (
  id BIGSERIAL PRIMARY KEY,
  api_key_id INTEGER NOT NULL REFERENCES api_keys(id) ON DELETE CASCADE,
  university_id INTEGER REFERENCES universities(id) ON DELETE SET NULL,
  faculty_id INTEGER REFERENCES faculties(id) ON DELETE SET NULL,
  bucket_start TIMESTAMPTZ NOT NULL,
  operation_id VARCHAR(120) NOT NULL,
  status_class VARCHAR(3) NOT NULL CHECK (status_class IN ('2xx', '3xx', '4xx', '5xx')),
  request_count BIGINT NOT NULL CHECK (request_count >= 0),
  latency_sum_ms BIGINT NOT NULL CHECK (latency_sum_ms >= 0),
  latency_max_ms INTEGER NOT NULL CHECK (latency_max_ms >= 0),
  flushed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_api_usage_hourly_bucket UNIQUE (bucket_start, api_key_id, operation_id, status_class)
);

CREATE INDEX IF NOT EXISTS idx_api_usage_hourly_scope_time
  ON api_usage_hourly (university_id, faculty_id, bucket_start DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_hourly_key_time
  ON api_usage_hourly (api_key_id, bucket_start DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_hourly_operation_time
  ON api_usage_hourly (operation_id, bucket_start DESC);

CREATE TABLE IF NOT EXISTS api_usage_quotas (
  id SERIAL PRIMARY KEY,
  api_key_id INTEGER NOT NULL UNIQUE REFERENCES api_keys(id) ON DELETE CASCADE,
  monthly_request_budget BIGINT NOT NULL CHECK (monthly_request_budget > 0),
  warning_thresholds SMALLINT[] NOT NULL DEFAULT ARRAY[75, 90, 100],
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_by INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_api_usage_quota_thresholds CHECK (
    cardinality(warning_thresholds) > 0
    AND warning_thresholds <@ ARRAY[50, 75, 80, 90, 95, 100]::SMALLINT[]
  )
);

CREATE TABLE IF NOT EXISTS api_usage_alerts (
  id BIGSERIAL PRIMARY KEY,
  api_key_id INTEGER NOT NULL REFERENCES api_keys(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  threshold SMALLINT NOT NULL CHECK (threshold BETWEEN 1 AND 100),
  observed_requests BIGINT NOT NULL CHECK (observed_requests >= 0),
  budget BIGINT NOT NULL CHECK (budget > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  acknowledged_at TIMESTAMPTZ,
  acknowledged_by INTEGER,
  CONSTRAINT uq_api_usage_alert_period UNIQUE (api_key_id, period_start, threshold)
);

CREATE INDEX IF NOT EXISTS idx_api_usage_alerts_key_created
  ON api_usage_alerts (api_key_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_alerts_unacknowledged
  ON api_usage_alerts (created_at DESC) WHERE acknowledged_at IS NULL;
