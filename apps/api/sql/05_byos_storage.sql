-- Opt-in BYOS (Bring Your Own Storage) status columns, institution plan only.
-- Purely a status mirror of the storage service's `provider_scope_bindings`
-- row for this institution — see Infrastructure/storage/HttpStorageAdminClient.ts.
--
-- Only needed for databases created BEFORE this migration existed (already
-- applied to prod and dev Aiven as of 2026-07-14). A from-scratch setup does
-- NOT need this file — 01_create.sql already includes these columns directly.

ALTER TABLE universities
  ADD COLUMN IF NOT EXISTS byos_storage_enabled boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS byos_storage_provider_id text;

ALTER TABLE faculties
  ADD COLUMN IF NOT EXISTS byos_storage_enabled boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS byos_storage_provider_id text;
