-- Webhook + transactional outbox center MVP. Additive only; apply after the existing migrations.
-- Secrets are encrypted by the API and are never returned after create/rotate.

CREATE TABLE IF NOT EXISTS webhook_endpoints (
  id serial PRIMARY KEY,
  name varchar(150) NOT NULL,
  url text NOT NULL,
  university_id integer REFERENCES universities(id) ON DELETE CASCADE,
  faculty_id integer REFERENCES faculties(id) ON DELETE CASCADE,
  secret_ciphertext text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_by integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT webhook_endpoints_one_scope CHECK ((university_id IS NULL) <> (faculty_id IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_webhook_endpoints_scope_active ON webhook_endpoints(university_id, faculty_id, active);

CREATE TABLE IF NOT EXISTS webhook_subscriptions (
  id serial PRIMARY KEY,
  endpoint_id integer NOT NULL REFERENCES webhook_endpoints(id) ON DELETE CASCADE,
  event_type varchar(120) NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_webhook_subscriptions_endpoint_event UNIQUE (endpoint_id, event_type)
);
CREATE INDEX IF NOT EXISTS idx_webhook_subscriptions_event_active ON webhook_subscriptions(event_type, active);

CREATE TABLE IF NOT EXISTS outbox_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_type varchar(120) NOT NULL,
  aggregate_type varchar(80) NOT NULL,
  aggregate_id varchar(120),
  university_id integer REFERENCES universities(id) ON DELETE CASCADE,
  faculty_id integer REFERENCES faculties(id) ON DELETE CASCADE,
  payload jsonb NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_outbox_events_event_id UNIQUE (event_id)
);
CREATE INDEX IF NOT EXISTS idx_outbox_events_pending ON outbox_events(published_at, created_at) WHERE published_at IS NULL;

CREATE TABLE IF NOT EXISTS webhook_deliveries (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  outbox_event_id bigint NOT NULL REFERENCES outbox_events(id) ON DELETE CASCADE,
  endpoint_id integer NOT NULL REFERENCES webhook_endpoints(id) ON DELETE CASCADE,
  status varchar(20) NOT NULL DEFAULT 'pending',
  attempt_count integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz,
  last_status_code integer,
  last_error varchar(500),
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_webhook_deliveries_event_endpoint UNIQUE (outbox_event_id, endpoint_id),
  CONSTRAINT webhook_deliveries_status_check CHECK (status IN ('pending', 'in_flight', 'succeeded', 'failed', 'dead_letter'))
);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_queue ON webhook_deliveries(status, next_attempt_at, locked_until);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_endpoint_created ON webhook_deliveries(endpoint_id, created_at DESC);
