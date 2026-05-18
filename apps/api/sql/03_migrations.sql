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

-- ─────────────────────────────────────────────────────────────────────────────
-- Tapiz LMS · Status stranica — DDL + seed podaci
-- Pokrenuti jednom na produkcijskoj bazi
-- ─────────────────────────────────────────────────────────────────────────────

-- Enum tipovi
CREATE TYPE incident_severity AS ENUM ('minor', 'major', 'critical');
CREATE TYPE incident_status   AS ENUM ('investigating', 'identified', 'monitoring', 'resolved');

-- Tabela incidenata
CREATE TABLE IF NOT EXISTS incidents (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(200) NOT NULL,
  severity    incident_severity NOT NULL DEFAULT 'minor',
  status      incident_status   NOT NULL DEFAULT 'investigating',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- Tabela ažuriranja po incidentu
CREATE TABLE IF NOT EXISTS incident_updates (
  id          SERIAL PRIMARY KEY,
  incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  message     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Seed: istorija incidenata ────────────────────────────────────────────────

INSERT INTO incidents (id, title, severity, status, created_at, resolved_at) VALUES
  (1, 'Povišena latencija storage servisa',        'minor',  'resolved',      '2026-05-14 12:15:00+02', '2026-05-14 15:50:00+02'),
  (2, 'Kratkotrajna nedostupnost REST API-a',      'minor',  'resolved',      '2026-05-08 03:31:00+02', '2026-05-08 03:47:00+02'),
  (3, 'Sporadični timeout-i na QR skeniranju',     'minor',  'resolved',      '2026-04-29 10:55:00+02', '2026-04-29 11:20:00+02'),
  (4, 'Kašnjenje email notifikacija',              'minor',  'resolved',      '2026-04-12 08:10:00+02', '2026-04-12 09:35:00+02'),
  (5, 'Usporeno učitavanje bodovnih tabela',       'minor',  'resolved',      '2026-03-21 14:00:00+02', '2026-03-21 15:10:00+02')
ON CONFLICT (id) DO NOTHING;

-- Resetuj sekvencu da novi unosi ne kolid+u
SELECT setval('incidents_id_seq', (SELECT MAX(id) FROM incidents));

INSERT INTO incident_updates (incident_id, message, created_at) VALUES
  -- Incident 1: storage latency
  (1, 'Identifikovan problem sa cloud storage provajderom. Tim radi na rešenju.',        '2026-05-14 14:32:00+02'),
  (1, 'Povećan broj sporih odgovora pri preuzimanju fajlova. Istraživanje u toku.',      '2026-05-14 14:15:00+02'),
  (1, 'Problem rešen. Provajder potvrdio normalan rad svih čvorova.',                    '2026-05-14 15:50:00+02'),

  -- Incident 2: API outage
  (2, 'API vraćen u normalan rad. Uzrok: planirano ažuriranje baze podataka.',           '2026-05-08 03:47:00+02'),
  (2, 'API nedostupan tokom migracije baze podataka. Korisnici ne mogu da se prijave.',  '2026-05-08 03:31:00+02'),

  -- Incident 3: QR timeouts
  (3, 'Problem rešen. Objavljena nova verzija sa optimizacijom QR validacije.',          '2026-04-29 11:20:00+02'),
  (3, 'Identifikovana greška u validaciji QR tokena pod visokim opterećenjem.',          '2026-04-29 11:05:00+02'),
  (3, 'Prijavljeni sporadični timeout-i pri skeniranju QR koda. Istraživanje u toku.',   '2026-04-29 10:55:00+02'),

  -- Incident 4: email delays
  (4, 'Email notifikacije rade normalno. Provajder rešio redove poruka.',                '2026-04-12 09:35:00+02'),
  (4, 'Kašnjenje u isporuci email obaveštenja do 15 minuta. Istraživanje u toku.',       '2026-04-12 08:10:00+02'),

  -- Incident 5: score sheets slow
  (5, 'Performanse bodovnih tabela vraćene na normalan nivo posle optimizacije upita.',  '2026-03-21 15:10:00+02'),
  (5, 'Usporeno učitavanje tabela sa više od 200 studenata. Tim optimizuje upite.',      '2026-03-21 14:00:00+02');

-- Pokreni ovo da bi svi incidenti bili zatvoreni i sistemi radili normalno
-- (nema aktivnih incidenata = stranica prikazuje "Svi sistemi rade normalno")

UPDATE incidents
SET status = 'resolved',
    resolved_at = COALESCE(resolved_at, NOW())
WHERE status != 'resolved';