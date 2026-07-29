-- #159 login-anomaly alerts: record successful sign-ins so a new one can be recognised as new.
--
-- Additive and idempotent. Safe to run on a live database: nothing reads this table until the
-- code that writes it ships, and an empty table simply means "no history", which suppresses
-- alerts rather than firing them (see LoginAnomalyService.NEW_ACCOUNT_GRACE).

CREATE TABLE IF NOT EXISTS login_events (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER      NOT NULL,
  role          VARCHAR(20)  NOT NULL,
  ip_prefix     VARCHAR(45),
  device        VARCHAR(120),
  method        VARCHAR(20)  NOT NULL,
  is_new_device BOOLEAN      NOT NULL DEFAULT FALSE,
  notified_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Hot path: "recent sign-ins for this account, newest first".
CREATE INDEX IF NOT EXISTS idx_login_events_user_created
  ON login_events (user_id, role, created_at);

-- Retention prunes by age across all accounts.
CREATE INDEX IF NOT EXISTS idx_login_events_created
  ON login_events (created_at);
