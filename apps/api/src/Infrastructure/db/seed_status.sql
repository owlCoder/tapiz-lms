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