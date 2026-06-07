
-- 2026-06-06 License system: digital license keys as source of truth.
DO $$ BEGIN
  ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'license_issued';
  ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'license_activated';
  ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'license_revoked';
  ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'license_deactivated';
  ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'license_reactivated';
  ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'license_extended';
  ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'license_upgraded';
  ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'license_expired';
  ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'license_sent';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS licenses (
  id serial PRIMARY KEY,
  key varchar(32) NOT NULL UNIQUE,
  plan varchar(32) NOT NULL CHECK (plan IN ('starter','pro','institution')),
  status varchar(24) NOT NULL DEFAULT 'unused' CHECK (status IN ('unused','active','revoked','expired','deactivated')),
  max_subjects integer NULL,
  bound_type varchar(24) NULL CHECK (bound_type IN ('faculty','university')),
  bound_id integer NULL,
  issued_to_email text NULL,
  notes text NULL,
  discount_note text NULL,
  is_trial boolean NOT NULL DEFAULT false,
  trial_days integer NULL,
  issued_by integer NULL REFERENCES super_admins(id) ON DELETE SET NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  activated_at timestamptz NULL,
  expires_at timestamptz NULL,
  revoked_at timestamptz NULL,
  revoked_reason text NULL,
  supersedes_license_id integer NULL REFERENCES licenses(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_licenses_status_plan ON licenses(status, plan);
CREATE INDEX IF NOT EXISTS idx_licenses_bound ON licenses(bound_type, bound_id);
CREATE INDEX IF NOT EXISTS idx_licenses_expires ON licenses(expires_at);

ALTER TABLE faculties ADD COLUMN IF NOT EXISTS license_id integer NULL REFERENCES licenses(id) ON DELETE SET NULL;
ALTER TABLE universities ADD COLUMN IF NOT EXISTS license_id integer NULL REFERENCES licenses(id) ON DELETE SET NULL;
