-- ══════════════════════════════════════════════════════════════
-- ETAPA 1 — Plan sistem (ALTER TABLE assistants)
-- ══════════════════════════════════════════════════════════════

ALTER TABLE assistants
  ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'pro',
  ADD COLUMN IF NOT EXISTS "planExpiresAt" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "planUpdatedAt" TIMESTAMPTZ;

-- ══════════════════════════════════════════════════════════════
-- ETAPA 4 — Institucionalna hijerarhija: 4 tabele
-- ══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS universities (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  city TEXT,
  country TEXT DEFAULT 'Serbia',
  contact_email TEXT,
  website TEXT,
  plan TEXT NOT NULL DEFAULT 'starter',
  license_active BOOLEAN DEFAULT FALSE,
  license_expires_at TIMESTAMPTZ,
  license_updated_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS faculties (
  id SERIAL PRIMARY KEY,
  university_id INTEGER NOT NULL REFERENCES universities(id),
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  city TEXT,
  contact_email TEXT,
  website TEXT,
  plan TEXT NOT NULL DEFAULT 'starter',
  license_active BOOLEAN DEFAULT FALSE,
  license_expires_at TIMESTAMPTZ,
  license_updated_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  faculty_id INTEGER NOT NULL REFERENCES faculties(id),
  name TEXT NOT NULL,
  short_name TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chairs (
  id SERIAL PRIMARY KEY,
  department_id INTEGER NOT NULL REFERENCES departments(id),
  name TEXT NOT NULL,
  short_name TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- FK na assistants (nullable — asistent može biti bez institucionalne veze)
ALTER TABLE assistants
  ADD COLUMN IF NOT EXISTS "universityId" INTEGER REFERENCES universities(id),
  ADD COLUMN IF NOT EXISTS "facultyId"    INTEGER REFERENCES faculties(id),
  ADD COLUMN IF NOT EXISTS "departmentId" INTEGER REFERENCES departments(id),
  ADD COLUMN IF NOT EXISTS "chairId"      INTEGER REFERENCES chairs(id);

-- FK na students (nullable)
ALTER TABLE students
  ADD COLUMN IF NOT EXISTS "universityId" INTEGER REFERENCES universities(id),
  ADD COLUMN IF NOT EXISTS "facultyId"    INTEGER REFERENCES faculties(id);

-- ══════════════════════════════════════════════════════════════
-- ETAPA 5 — Super admins tabela
-- ══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS super_admins (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  two_factor_enabled BOOLEAN DEFAULT TRUE,
  two_factor_method TEXT DEFAULT 'totp',
  totp_secret TEXT,
  totp_recovery_codes TEXT,
  last_login_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ══════════════════════════════════════════════════════════════
-- ETAPA 7 — Faculty managers tabela
-- ══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS faculty_managers (
  id SERIAL PRIMARY KEY,
  faculty_id INTEGER NOT NULL REFERENCES faculties(id),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  two_factor_enabled BOOLEAN DEFAULT TRUE,
  two_factor_method TEXT DEFAULT 'totp',
  totp_secret TEXT,
  totp_recovery_codes TEXT,
  last_login_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
