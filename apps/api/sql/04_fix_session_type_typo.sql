-- Fix typo: "Labaratorijske vežbe" → "Laboratorijske vežbe"
-- 2026-06-30: 2 rows had this misspelling which failed Zod enum validation
-- on sessionList / attendanceAll responses. Run once on prod Aiven DB.
UPDATE sessions
SET "sessionType" = 'Laboratorijske vežbe'
WHERE "sessionType" = 'Labaratorijske vežbe';
