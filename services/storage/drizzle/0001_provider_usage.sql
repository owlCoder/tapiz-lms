-- Tapiz Storage v2 — provider-level usage guard.
-- Not part of planstorage.md section 9 (added afterward): R2's free tier (and
-- similarly capped tiers on other providers) has no hard cap of its own on
-- storage/ops, so this tracks and blocks against it before overage/billing
-- surprises happen. Run via `npm run db:push` (drizzle-kit push) for local
-- dev, or applied once against Neon for production.

CREATE TABLE IF NOT EXISTS provider_limits (
  provider_id          text PRIMARY KEY REFERENCES storage_providers(id),
  storage_bytes_limit  bigint,
  class_a_ops_limit    bigint,
  class_b_ops_limit    bigint,
  soft_threshold_pct   smallint NOT NULL DEFAULT 90,
  set_by               text NOT NULL,
  updated_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS provider_usage (
  provider_id   text NOT NULL REFERENCES storage_providers(id),
  period        text NOT NULL, -- 'YYYY-MM'
  storage_bytes bigint NOT NULL DEFAULT 0,
  class_a_ops   bigint NOT NULL DEFAULT 0,
  class_b_ops   bigint NOT NULL DEFAULT 0,
  updated_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (provider_id, period)
);
