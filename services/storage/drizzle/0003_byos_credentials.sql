-- Tapiz Storage v2 — BYOS credential storage.
-- `credentials_ref` becomes nullable (Tapiz-owned providers keep using it);
-- `credentials_ciphertext` holds an AES-256-GCM envelope-encrypted blob for
-- institution-supplied (BYOS) providers — see src/providers/credentialCrypto.ts.
-- Exactly one of the two columns is set per row, enforced at the application
-- layer (adminSchemas.ts createProviderSchema `.refine`), not a DB constraint,
-- to keep the migration additive/non-breaking.
-- Run via `npm run db:push` (drizzle-kit push) for local dev, or applied once
-- against Neon for production.

ALTER TABLE storage_providers
  ALTER COLUMN credentials_ref DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS credentials_ciphertext text,
  ADD COLUMN IF NOT EXISTS is_byos boolean NOT NULL DEFAULT false;
