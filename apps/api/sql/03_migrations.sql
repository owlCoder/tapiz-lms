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

-- ══════════════════════════════════════════════════════════════
-- ETAPA 8 — Notifications refactor: broadcast model
-- Zamenjuje fan-out (N kopija) jednim zapisom + tabela čitanja
-- ══════════════════════════════════════════════════════════════

-- Stare notifikacije su nekompatibilne sa novom strukturom — briši ih pre migracije
DELETE FROM notifications;

-- Migrate existing data before dropping columns
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='notifications' AND column_name='student_id'
  ) THEN
    ALTER TABLE notifications
      ADD COLUMN IF NOT EXISTS assistant_id INTEGER REFERENCES assistants(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS target_student_id INTEGER REFERENCES students(id) ON DELETE CASCADE;

    UPDATE notifications SET target_student_id = student_id WHERE target_student_id IS NULL;

    ALTER TABLE notifications DROP COLUMN IF EXISTS student_id;
    ALTER TABLE notifications DROP COLUMN IF EXISTS "isRead";
  END IF;
END $$;

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS assistant_id INTEGER REFERENCES assistants(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS target_student_id INTEGER REFERENCES students(id) ON DELETE CASCADE;

ALTER TABLE notifications DROP COLUMN IF EXISTS "isRead";

CREATE TABLE IF NOT EXISTS notification_reads (
  notification_id INTEGER NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  student_id      INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  "readAt"        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (notification_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_notif_read_student ON notification_reads (student_id);
CREATE INDEX IF NOT EXISTS idx_notif_subject ON notifications (subject_id, "createdAt" DESC);

-- ══════════════════════════════════════════════════════════════
-- Performance — forms.createdAt index
-- ══════════════════════════════════════════════════════════════
CREATE INDEX IF NOT EXISTS idx_forms_created_at ON forms ("createdAt" DESC);

-- ══════════════════════════════════════════════════════════════
-- Uklanjanje nekorišćenih plan kolona sa assistants
-- Plan se uvek čita iz faculty/university licence (PlanService)
-- ══════════════════════════════════════════════════════════════
ALTER TABLE assistants
  DROP COLUMN IF EXISTS plan,
  DROP COLUMN IF EXISTS "planExpiresAt",
  DROP COLUMN IF EXISTS "planUpdatedAt";
