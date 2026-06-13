-- ══════════════════════════════════════════════════════════════
-- MIGRACIJA: uklanjanje status/incident sistema iz LMS-a
-- ══════════════════════════════════════════════════════════════
-- Status/incident/uptime su preseljeni u zaseban app (tapiz-cloud-status,
-- sopstvena MySQL baza, status.tapiz.site). Ovo briše stare LMS objekte.
--
-- POKRENI RUČNO NA LMS Aiven Postgres bazi TEK kada je novi status app live.
-- (Po želji prvo napravi dump: pg_dump -t incidents -t incident_updates -t uptime_checks ...)
-- ══════════════════════════════════════════════════════════════

-- 1. pg_cron job za čišćenje uptime tabele (ako postoji)
SELECT cron.unschedule('cleanup-uptime-checks')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'cleanup-uptime-checks');

-- 2. Tabele (incident_updates ima FK na incidents → CASCADE ih sklanja, ali eksplicitno je jasnije)
DROP TABLE IF EXISTS incident_updates;
DROP TABLE IF EXISTS incidents;
DROP TABLE IF EXISTS uptime_checks;

-- 3. Enum tipovi koje su incidenti koristili
DROP TYPE IF EXISTS incident_severity;
DROP TYPE IF EXISTS incident_status;
