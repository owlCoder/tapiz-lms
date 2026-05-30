-- ══════════════════════════════════════════════════════════════
-- Feature 7 — Tagovi za pitanja u banci
-- ══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS question_tags (
  id       SERIAL       PRIMARY KEY,
  bank_id  INTEGER      NOT NULL REFERENCES question_banks(id) ON DELETE CASCADE,
  name     VARCHAR(50)  NOT NULL,
  color    VARCHAR(7)   NOT NULL DEFAULT '#6366f1',
  UNIQUE(bank_id, name)
);

CREATE TABLE IF NOT EXISTS question_tag_assignments (
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  tag_id      INTEGER NOT NULL REFERENCES question_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, tag_id)
);

-- ══════════════════════════════════════════════════════════════
-- Feature 1 — Javni link za materijale
-- ══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS material_public_tokens (
  id          SERIAL      PRIMARY KEY,
  token       UUID        NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  material_id INTEGER     NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_material_public_tokens_material ON material_public_tokens(material_id);
CREATE INDEX IF NOT EXISTS idx_material_public_tokens_token    ON material_public_tokens(token);

-- ══════════════════════════════════════════════════════════════
-- Feature 8 — Uptime checks
-- ══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS uptime_checks (
  id               SERIAL       PRIMARY KEY,
  service_name     VARCHAR(100) NOT NULL,
  status           VARCHAR(20)  NOT NULL,
  response_time_ms INTEGER,
  checked_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_uptime_checks_checked_service
  ON uptime_checks (checked_at DESC, service_name);

-- ══════════════════════════════════════════════════════════════
-- Feature 9 — Branding logo za fakultet
-- ══════════════════════════════════════════════════════════════

ALTER TABLE faculties ADD COLUMN IF NOT EXISTS logo_url     VARCHAR(500) NULL;
ALTER TABLE faculties ADD COLUMN IF NOT EXISTS logo_file_id VARCHAR(500) NULL;

-- ══════════════════════════════════════════════════════════════
-- Feature 3 — Zaključavanje sheet-a
-- ══════════════════════════════════════════════════════════════

ALTER TABLE score_sheets ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT FALSE;

-- ══════════════════════════════════════════════════════════════
-- Feature 5 — TODO lista za asistenta
-- ══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS assistant_todos (
  id           SERIAL        PRIMARY KEY,
  assistant_id INTEGER       NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  content      TEXT          NOT NULL,
  is_done      BOOLEAN       NOT NULL DEFAULT FALSE,
  position     INTEGER       NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assistant_todos_assistant ON assistant_todos (assistant_id);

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
-- Napomena: incidents i incident_updates tabele su definisane u 01_create.sql
-- 03_migrations.sql sadrži samo dev seed sa realističnim podacima i prevodima
-- ─────────────────────────────────────────────────────────────────────────────

-- ─── Dev seed: briše stare i umeće realističnu istoriju incidenata sa prevodima

DELETE FROM incident_updates;
DELETE FROM incidents;
ALTER SEQUENCE incidents_id_seq RESTART WITH 1;
ALTER SEQUENCE incident_updates_id_seq RESTART WITH 1;

INSERT INTO incidents (id, title, translations, severity, status, created_at, resolved_at) VALUES
  (1,
   'Povišena latencija storage servisa',
   '{"en":"Elevated Storage Service Latency","fr":"Latence élevée du service de stockage","hu":"Megnövekedett tárolási szolgáltatás késleltetése","sr-Cyrl":"Повишена латенција storage сервиса"}',
   'minor', 'resolved', '2026-05-14 10:15:00+02', '2026-05-14 13:50:00+02'),

  (2,
   'Kratkotrajna nedostupnost REST API-ja',
   '{"en":"Brief REST API Outage","fr":"Brève indisponibilité de l''API REST","hu":"Rövid REST API kiesés","sr-Cyrl":"Краткотрајна недоступност REST API-ја"}',
   'major', 'resolved', '2026-05-08 02:31:00+02', '2026-05-08 03:02:00+02'),

  (3,
   'Sporadični timeout-i pri QR skeniranju',
   '{"en":"Sporadic Timeouts During QR Scanning","fr":"Délais d''attente sporadiques lors du scan QR","hu":"Szórványos időtúllépések QR-szkennelés közben","sr-Cyrl":"Спорадични тимаути при QR скенирању"}',
   'minor', 'resolved', '2026-04-29 09:55:00+02', '2026-04-29 11:20:00+02'),

  (4,
   'Kašnjenje u isporuci email obaveštenja',
   '{"en":"Email Notification Delivery Delays","fr":"Retards dans la livraison des notifications e-mail","hu":"E-mail értesítések kézbesítési késései","sr-Cyrl":"Кашњење у испоруци имејл обавештења"}',
   'minor', 'resolved', '2026-04-12 07:10:00+02', '2026-04-12 08:40:00+02'),

  (5,
   'Usporeno učitavanje bodovnih tabela',
   '{"en":"Slow Score Sheet Loading","fr":"Chargement lent des feuilles de notes","hu":"Lassú pontlap betöltés","sr-Cyrl":"Успорено учитавање табела поена"}',
   'minor', 'resolved', '2026-03-21 13:00:00+02', '2026-03-21 14:15:00+02'),

  (6,
   'Prekid sinhronizacije kalendara',
   '{"en":"Calendar Sync Disruption","fr":"Interruption de la synchronisation du calendrier","hu":"Naptár szinkronizációs zavar","sr-Cyrl":"Прекид синхронизације календара"}',
   'major', 'resolved', '2026-03-05 08:00:00+02', '2026-03-05 10:30:00+02'),

  (7,
   'Greška pri generisanju PDF izveštaja',
   '{"en":"PDF Report Generation Error","fr":"Erreur lors de la génération des rapports PDF","hu":"PDF-jelentés generálási hiba","sr-Cyrl":"Грешка при генерисању PDF извештаја"}',
   'minor', 'resolved', '2026-02-18 15:20:00+02', '2026-02-18 16:05:00+02');

SELECT setval('incidents_id_seq', (SELECT MAX(id) FROM incidents));

INSERT INTO incident_updates (incident_id, message, translations, created_at) VALUES

  -- Incident 1: storage latency
  (1, 'Primećen povećan broj sporih odgovora pri preuzimanju fajlova. Istraživanje pokrenuto.',
      '{"en":"Increased number of slow responses observed when downloading files. Investigation started.","fr":"Un nombre accru de réponses lentes a été observé lors du téléchargement de fichiers. Enquête lancée.","hu":"Megnövekedett számú lassú válasz észlelhető fájlletöltéskor. Vizsgálat elindítva.","sr-Cyrl":"Примећен повећан број спорих одговора при преузимању фајлова. Истрага покренута."}',
      '2026-05-14 10:15:00+02'),
  (1, 'Identifikovan problem kod cloud storage provajdera. Tim radi na rešenju zajedno sa provajderom.',
      '{"en":"Issue identified at the cloud storage provider. Team is working on a resolution with the provider.","fr":"Problème identifié chez le fournisseur de stockage cloud. L''équipe travaille sur une résolution avec le fournisseur.","hu":"Probléma azonosítva a felhőtárhely-szolgáltatónál. A csapat a megoldáson dolgozik a szolgáltatóval közösen.","sr-Cyrl":"Идентификован проблем код cloud storage провајдера. Тим ради на решењу заједно са провајдером."}',
      '2026-05-14 11:40:00+02'),
  (1, 'Incident rešen. Provajder potvrdio normalan rad svih čvorova. Latencija se vratila na uobičajene vrednosti.',
      '{"en":"Incident resolved. Provider confirmed normal operation of all nodes. Latency has returned to normal values.","fr":"Incident résolu. Le fournisseur a confirmé le fonctionnement normal de tous les nœuds. La latence est revenue à des valeurs normales.","hu":"Az incidens megoldódott. A szolgáltató megerősítette az összes csomópont normál működését. A késleltetés visszatért a szokásos értékekre.","sr-Cyrl":"Инцидент решен. Провајдер потврдио нормалан рад свих чворова. Латенција се вратила на уобичајене вредности."}',
      '2026-05-14 13:50:00+02'),

  -- Incident 2: API outage
  (2, 'REST API nedostupan. Korisnici ne mogu da se prijave ni da koriste aplikaciju. Tim hitno istražuje.',
      '{"en":"REST API unavailable. Users cannot log in or use the application. Team is investigating urgently.","fr":"L''API REST est indisponible. Les utilisateurs ne peuvent pas se connecter ni utiliser l''application. L''équipe enquête d''urgence.","hu":"A REST API nem érhető el. A felhasználók nem tudnak bejelentkezni vagy használni az alkalmazást. A csapat sürgősen vizsgálja.","sr-Cyrl":"REST API недоступан. Корисници не могу да се пријаве нити да користе апликацију. Тим хитно истражује."}',
      '2026-05-08 02:31:00+02'),
  (2, 'Identifikovan uzrok: neočekivana greška tokom automatskog ažuriranja baze podataka. Rollback u toku.',
      '{"en":"Root cause identified: unexpected error during automatic database update. Rollback in progress.","fr":"Cause identifiée : erreur inattendue lors de la mise à jour automatique de la base de données. Retour arrière en cours.","hu":"Kiváltó ok azonosítva: váratlan hiba az automatikus adatbázis-frissítés során. Visszaállítás folyamatban.","sr-Cyrl":"Идентификован узрок: неочекивана грешка током аутоматског ажурирања базе података. Rollback у току."}',
      '2026-05-08 02:48:00+02'),
  (2, 'Servis vraćen u normalan rad. Svi podaci su očuvani. Sprovedena dodatna provera integriteta baze.',
      '{"en":"Service restored to normal operation. All data preserved. Additional database integrity check performed.","fr":"Service rétabli en fonctionnement normal. Toutes les données sont préservées. Une vérification supplémentaire de l''intégrité de la base de données a été effectuée.","hu":"A szolgáltatás visszaállt a normál működésre. Minden adat megőrzött. Kiegészítő adatbázis-integritás ellenőrzés elvégezve.","sr-Cyrl":"Сервис враћен у нормалан рад. Сви подаци су очувани. Спроведена додатна провера интегритета базе."}',
      '2026-05-08 03:02:00+02'),

  -- Incident 3: QR timeouts
  (3, 'Prijavljeni sporadični timeout-i pri skeniranju QR koda na predavanjima. Istraživanje u toku.',
      '{"en":"Sporadic timeouts reported during QR code scanning at lectures. Investigation in progress.","fr":"Des délais d''attente sporadiques ont été signalés lors du scan des QR codes en cours. Enquête en cours.","hu":"Szórványos időtúllépéseket jelentettek QR-kód szkennelése közben előadásokon. Vizsgálat folyamatban.","sr-Cyrl":"Пријављени спорадични тимаути при скенирању QR кода на предавањима. Истрага у току."}',
      '2026-04-29 09:55:00+02'),
  (3, 'Identifikovana greška u validaciji QR tokena pod visokim opterećenjem (>80 istovremenih skeniranja).',
      '{"en":"Error identified in QR token validation under high load (>80 simultaneous scans).","fr":"Erreur identifiée dans la validation des jetons QR sous haute charge (>80 scans simultanés).","hu":"Hiba azonosítva a QR token validációban nagy terhelés esetén (>80 egyidejű szkennelés).","sr-Cyrl":"Идентификована грешка у валидацији QR токена под великим оптерећењем (>80 истовремених скенирања)."}',
      '2026-04-29 10:50:00+02'),
  (3, 'Objavljena zakrpa. QR validacija radi stabilno. Preporučujemo ažuriranje mobilne aplikacije.',
      '{"en":"Patch released. QR validation working stably. Mobile app update recommended.","fr":"Correctif publié. La validation QR fonctionne de manière stable. Mise à jour de l''application mobile recommandée.","hu":"Javítás kiadva. QR-validáció stabilan működik. Mobilalkalmazás frissítés ajánlott.","sr-Cyrl":"Објављена закрпа. QR валидација ради стабилно. Препоручујемо ажурирање мобилне апликације."}',
      '2026-04-29 11:20:00+02'),

  -- Incident 4: email delays
  (4, 'Kašnjenje u isporuci email obaveštenja do 20 minuta. Problem prijavljen email provajderu.',
      '{"en":"Email notification delivery delay of up to 20 minutes. Issue reported to email provider.","fr":"Retard de livraison des notifications e-mail allant jusqu''à 20 minutes. Problème signalé au fournisseur e-mail.","hu":"E-mail értesítések kézbesítési késése akár 20 percig. A problémát jelentettük az e-mail szolgáltatónak.","sr-Cyrl":"Кашњење у испоруци имејл обавештења до 20 минута. Проблем пријављен имејл провајдеру."}',
      '2026-04-12 07:10:00+02'),
  (4, 'Email provajder potvrdio preopterećenje redova poruka. Kapacitet se povećava.',
      '{"en":"Email provider confirmed message queue overload. Capacity is being increased.","fr":"Le fournisseur e-mail a confirmé une surcharge de la file de messages. La capacité est en cours d''augmentation.","hu":"Az e-mail szolgáltató megerősítette az üzenetsor-túlterhelést. A kapacitás növelése folyamatban van.","sr-Cyrl":"Имејл провајдер потврдио преоптерећење редова порука. Капацитет се повећава."}',
      '2026-04-12 07:55:00+02'),
  (4, 'Email isporuka normalizovana. Zaostale poruke poslate. Monitoring nastavlja praćenje.',
      '{"en":"Email delivery normalized. Backlogged messages sent. Monitoring continues.","fr":"La livraison des e-mails est normalisée. Les messages en attente ont été envoyés. La surveillance continue.","hu":"Az e-mail kézbesítés normalizálódott. A hátralékos üzenetek elküldve. A monitorozás folytatódik.","sr-Cyrl":"Имејл испорука нормализована. Заостале поруке послате. Мониторинг наставља праћење."}',
      '2026-04-12 08:40:00+02'),

  -- Incident 5: slow score sheets
  (5, 'Usporeno učitavanje bodovnih tabela za predmete sa više od 150 studenata. Tim analizuje upite.',
      '{"en":"Slow loading of score sheets for subjects with more than 150 students. Team analyzing queries.","fr":"Chargement lent des feuilles de notes pour les matières avec plus de 150 étudiants. L''équipe analyse les requêtes.","hu":"Lassú pontlap betöltés 150 feletti hallgatói létszámú tantárgyaknál. A csapat az adatbázis-lekérdezéseket elemzi.","sr-Cyrl":"Успорено учитавање табела поена за предмете са више од 150 студената. Тим анализује упите."}',
      '2026-03-21 13:00:00+02'),
  (5, 'Identifikovan neefikasan upit bez indeksa pri spajanju tabela ocena i prisustva. Optimizacija u toku.',
      '{"en":"Inefficient unindexed query identified when joining grade and attendance tables. Optimization in progress.","fr":"Requête inefficace sans index identifiée lors de la jointure des tables de notes et de présences. Optimisation en cours.","hu":"Nem indexelt, nem hatékony lekérdezés azonosítva az érdemjegy- és jelenléti táblák illesztésekor. Optimalizálás folyamatban.","sr-Cyrl":"Идентификован нееfikасан упит без индекса при спајању табела оцена и присуства. Оптимизација у току."}',
      '2026-03-21 13:45:00+02'),
  (5, 'Optimizacija završena. Vreme učitavanja smanjeno sa ~8s na ~0.4s za tabele sa 500 studenata.',
      '{"en":"Optimization complete. Load time reduced from ~8s to ~0.4s for tables with 500 students.","fr":"Optimisation terminée. Le temps de chargement est passé de ~8s à ~0,4s pour les tableaux avec 500 étudiants.","hu":"Az optimalizálás befejezve. A betöltési idő ~8s-ről ~0,4s-re csökkent 500 hallgatós táblázatoknál.","sr-Cyrl":"Оптимизација завршена. Време учитавања смањено са ~8s на ~0,4s за табеле са 500 студената."}',
      '2026-03-21 14:15:00+02'),

  -- Incident 6: calendar sync
  (6, 'Sinhronizacija kalendara između nastavnih planova i termina prestala da radi. Korisnici prijavljuju nestale termine.',
      '{"en":"Calendar synchronization between course plans and sessions stopped working. Users reporting missing sessions.","fr":"La synchronisation du calendrier entre les plans de cours et les séances a cessé de fonctionner. Les utilisateurs signalent des séances manquantes.","hu":"A naptár szinkronizáció a tantervek és foglalkozások között leállt. Felhasználók hiányzó foglalkozásokat jeleznek.","sr-Cyrl":"Синхронизација календара између наставних планова и термина престала да ради. Корисници пријављују нестале термине."}',
      '2026-03-05 08:00:00+02'),
  (6, 'Uzrok: greška u webhook handleru nakon deploy-a v2.3.1. Hitni rollback pokrenut.',
      '{"en":"Cause: bug in webhook handler after v2.3.1 deploy. Emergency rollback initiated.","fr":"Cause : bug dans le gestionnaire de webhook après le déploiement de la v2.3.1. Retour arrière d''urgence initié.","hu":"Ok: hiba a webhook kezelőben a v2.3.1 telepítés után. Vészhelyzeti visszaállítás megkezdve.","sr-Cyrl":"Узрок: грешка у webhook handler-у након deploy-а v2.3.1. Хитни rollback покренут."}',
      '2026-03-05 08:55:00+02'),
  (6, 'Rollback uspešan. Sinhronizacija obnovljena. Nedostajući termini automatski regenerisani iz nastavnih planova.',
      '{"en":"Rollback successful. Sync restored. Missing sessions automatically regenerated from course plans.","fr":"Retour arrière réussi. Synchronisation rétablie. Les séances manquantes ont été automatiquement régénérées à partir des plans de cours.","hu":"A visszaállítás sikeres. A szinkronizáció helyreállt. A hiányzó foglalkozások automatikusan újragenerálva a tantervekből.","sr-Cyrl":"Rollback успешан. Синхронизација обновљена. Недостајући термини аутоматски регенерисани из наставних планова."}',
      '2026-03-05 10:30:00+02'),

  -- Incident 7: PDF generation error
  (7, 'Greška pri generisanju PDF izveštaja za predmete sa dijakritičkim znacima u nazivu.',
      '{"en":"Error generating PDF reports for subjects with diacritical characters in the name.","fr":"Erreur lors de la génération de rapports PDF pour les matières contenant des caractères diacritiques dans leur nom.","hu":"Hiba a PDF-jelentések generálásakor az ékezetes karaktereket tartalmazó tantárgyneveknél.","sr-Cyrl":"Грешка при генерисању PDF извештаја за предмете са дијакритичким знаковима у називу."}',
      '2026-02-18 15:20:00+02'),
  (7, 'Identifikovano: PDF renderer ne podržava UTF-8 fontove ispravno. Zamena fonta u toku.',
      '{"en":"Identified: PDF renderer does not handle UTF-8 fonts correctly. Font replacement in progress.","fr":"Identifié : le moteur de rendu PDF ne gère pas correctement les polices UTF-8. Remplacement de la police en cours.","hu":"Azonosítva: a PDF renderelő nem kezeli helyesen az UTF-8 betűkészleteket. Betűkészlet-csere folyamatban.","sr-Cyrl":"Идентификовано: PDF renderer не подржава UTF-8 фонтове исправно. Замена фонта у току."}',
      '2026-02-18 15:45:00+02'),
  (7, 'Zakrpa primenjena. PDF izveštaji se generišu ispravno za sve skupove znakova.',
      '{"en":"Patch applied. PDF reports now generate correctly for all character sets.","fr":"Correctif appliqué. Les rapports PDF se génèrent désormais correctement pour tous les jeux de caractères.","hu":"Javítás alkalmazva. A PDF-jelentések most már helyesen generálódnak minden karakterkészletnél.","sr-Cyrl":"Закрпа примењена. PDF извештаји се генеришу исправно за све скупове знакова."}',
      '2026-02-18 16:05:00+02');

SELECT setval('incident_updates_id_seq', (SELECT MAX(id) FROM incident_updates));

-- ============================================================
-- Feature: Central news (public + admin)
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'news_post_type') THEN
    CREATE TYPE news_post_type AS ENUM ('maintenance', 'news', 'info');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS news_posts (
  id SERIAL PRIMARY KEY,
  title VARCHAR(220) NOT NULL,
  summary TEXT NOT NULL,
  content_markdown TEXT NOT NULL,
  type news_post_type NOT NULL DEFAULT 'news',
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  author_id INTEGER REFERENCES super_admins(id) ON DELETE SET NULL,
  author_role VARCHAR(30) NOT NULL DEFAULT 'super_admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_news_posts_published ON news_posts(is_published, published_at);
CREATE INDEX IF NOT EXISTS idx_news_posts_created_at ON news_posts(created_at);

-- Change quiz_questions.question_id FK from RESTRICT to CASCADE
ALTER TABLE quiz_questions DROP CONSTRAINT IF EXISTS quiz_questions_question_id_fkey;
ALTER TABLE quiz_questions ADD CONSTRAINT quiz_questions_question_id_fkey
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;

-- ══════════════════════════════════════════════════════════════
-- Feature — Javno deljenje rezultata forme
-- ══════════════════════════════════════════════════════════════
ALTER TABLE forms ADD COLUMN IF NOT EXISTS "isResultsPublic" BOOLEAN NOT NULL DEFAULT FALSE;


-- ══════════════════════════════════════════════════════════════
-- Feature — Smerovi po fakultetu (study_programs)
-- Zamenjuje hardkodovanu listu smerova u frontend-u.
-- Studenti biraju smer iz baze pri registraciji.
-- Faculty manager kreira i deaktivira smerove.
-- ══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS study_programs (
  id           SERIAL        PRIMARY KEY,
  faculty_id   INTEGER       NOT NULL REFERENCES faculties(id),
  name         TEXT          NOT NULL,
  short_name   VARCHAR(20)   NOT NULL,
  full_name    TEXT,
  english_name TEXT,
  is_active    BOOLEAN                  DEFAULT TRUE,
  created_at   TIMESTAMPTZ              DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_study_programs_faculty_active
  ON study_programs (faculty_id, is_active)
  WHERE is_active = TRUE;

-- ══════════════════════════════════════════════════════════════
-- Feature — Draft odgovori za kviz pokušaj (offline fallback)
-- ══════════════════════════════════════════════════════════════
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS "draftAnswers" JSONB DEFAULT '{}';

-- ══════════════════════════════════════════════════════════════
-- Security fix — constraint i index za reliability
-- ══════════════════════════════════════════════════════════════

-- Spreči duplikate sessiona po predmetu/tipu/broju.
-- Pre pokretanja provjeri duplikate:
--   SELECT subject_id, "sessionNumber", "sessionType", COUNT(*)
--   FROM sessions GROUP BY subject_id, "sessionNumber", "sessionType" HAVING COUNT(*) > 1;
CREATE UNIQUE INDEX IF NOT EXISTS uq_sessions_subject_number_type
  ON sessions (subject_id, "sessionNumber", "sessionType");

-- Spreči više aktivnih (nepredatih) kviz pokušaja za isti student/kviz.
-- Pre pokretanja provjeri duplikate:
--   SELECT quiz_id, student_id, COUNT(*)
--   FROM quiz_attempts WHERE "submittedAt" IS NULL
--   GROUP BY quiz_id, student_id HAVING COUNT(*) > 1;
CREATE UNIQUE INDEX IF NOT EXISTS uq_quiz_attempt_active
  ON quiz_attempts (quiz_id, student_id)
  WHERE "submittedAt" IS NULL;

-- Pokriva countAttempts (submittedAt IS NOT NULL) i autoSubmit lookup.
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_quiz_student_submitted
  ON quiz_attempts (quiz_id, student_id, "submittedAt");

-- ══════════════════════════════════════════════════════════════
-- FK fix — assistants.departmentId / chairId: ON DELETE SET NULL
-- Brisanje katedre ili departmana automatski nulluje vezu na asistentu.
-- ══════════════════════════════════════════════════════════════
ALTER TABLE assistants DROP CONSTRAINT IF EXISTS assistants_departmentId_fkey;
ALTER TABLE assistants DROP CONSTRAINT IF EXISTS assistants_chairId_fkey;
ALTER TABLE assistants DROP CONSTRAINT IF EXISTS "assistants_departmentId_fkey";
ALTER TABLE assistants DROP CONSTRAINT IF EXISTS "assistants_chairId_fkey";

ALTER TABLE assistants
  ADD CONSTRAINT "assistants_departmentId_fkey"
    FOREIGN KEY ("departmentId") REFERENCES departments(id) ON DELETE SET NULL,
  ADD CONSTRAINT "assistants_chairId_fkey"
    FOREIGN KEY ("chairId") REFERENCES chairs(id) ON DELETE SET NULL;

-- ══════════════════════════════════════════════════════════════
-- Feature — Audit log (beleženje važnih akcija)
-- Auto-brisanje posle 2 nedelje via cron.
-- ══════════════════════════════════════════════════════════════

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'audit_action') THEN
    CREATE TYPE audit_action AS ENUM (
      'login', 'logout', 'password_reset', 'two_factor_enabled', 'two_factor_disabled',
      'session_created', 'session_updated', 'session_deleted',
      'attendance_added', 'attendance_removed',
      'student_activated', 'student_deactivated', 'student_faculty_changed',
      'assistant_activated', 'assistant_deactivated', 'assistant_institution_changed', 'assistant_plan_changed',
      'sheet_created', 'sheet_deleted', 'sheet_locked', 'sheet_unlocked',
      'form_created', 'form_deleted',
      'quiz_created', 'quiz_deleted', 'quiz_published',
      'assistant_created', 'department_created', 'department_archived', 'chair_created', 'chair_archived',
      'faculty_created', 'faculty_deleted', 'university_created', 'university_deleted',
      'manager_created', 'manager_deleted'
    );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS audit_logs (
  id          SERIAL        PRIMARY KEY,
  actor_id    INTEGER       NOT NULL,
  actor_role  VARCHAR(30)   NOT NULL,
  faculty_id  INTEGER       REFERENCES faculties(id) ON DELETE SET NULL,
  action      audit_action  NOT NULL,
  entity_type VARCHAR(60),
  entity_id   INTEGER,
  meta        TEXT,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_faculty_created ON audit_logs (faculty_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_actor_created   ON audit_logs (actor_id,   created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_created_at      ON audit_logs (created_at DESC);

-- ══════════════════════════════════════════════════════════════
-- Feature — Odobrenje novoregistrovanih studentskih naloga
-- Novi studenti imaju isApproved=FALSE dok FM ili asistent ne odobre.
-- Postojeći studenti migriraju se sa isApproved=TRUE (retroaktivno).
-- ══════════════════════════════════════════════════════════════
ALTER TABLE students ADD COLUMN IF NOT EXISTS "isApproved" BOOLEAN NOT NULL DEFAULT FALSE;

-- Postojeći studenti su već verifikovani — svi se smatraju odobrenima.
UPDATE students SET "isApproved" = TRUE WHERE "isApproved" = FALSE;

-- Partial index za brzo učitavanje reda čekanja odobrenja po fakultetu.
CREATE INDEX IF NOT EXISTS idx_students_pending_approval
  ON students ("facultyId", "isApproved")
  WHERE "isApproved" = FALSE;

-- Dodata vrednost u audit_action enum za logovanje odobrenja.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumlabel = 'student_approved'
      AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'audit_action')
  ) THEN
    ALTER TYPE audit_action ADD VALUE 'student_approved';
  END IF;
END $$;
