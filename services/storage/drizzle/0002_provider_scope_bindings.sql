-- Tapiz Storage v2 — opt-in BYOS (Bring Your Own Storage) scope bindings.
-- A row here means the institution behind that scope prefix has explicitly
-- configured their own bucket. No row = default provider, unchanged behavior
-- for every Starter/Pro tenant and any Institution tenant that hasn't opted in.
-- Run via `npm run db:push` (drizzle-kit push) for local dev, or applied once
-- against Neon for production.

CREATE TABLE IF NOT EXISTS provider_scope_bindings (
  scope_prefix  text PRIMARY KEY,
  provider_id   text NOT NULL REFERENCES storage_providers(id),
  set_by        text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
