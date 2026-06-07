-- Run this manually only during the coordinated cutover described in tapiz-beta-ver-leave.md.
-- It is intentionally separated from normal schema migrations so a deploy does not silently
-- downgrade every active Pro/Institution tenant before replacement keys are issued.

UPDATE faculties
SET
  plan = 'starter',
  license_active = false,
  license_id = NULL,
  license_expires_at = NULL,
  license_updated_at = now()
WHERE plan IN ('pro', 'institution') OR license_active = true;

UPDATE universities
SET
  plan = 'starter',
  license_active = false,
  license_id = NULL,
  license_expires_at = NULL,
  license_updated_at = now()
WHERE plan IN ('pro', 'institution') OR license_active = true;
