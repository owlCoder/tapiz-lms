-- ------------------------------------------------------------
-- Provera — lista tabela sa brojem kolona
-- ------------------------------------------------------------
SELECT
  tablename,
  (SELECT COUNT(*)
   FROM information_schema.columns
   WHERE table_name = t.tablename AND table_schema = 'public') AS broj_kolona
FROM pg_tables t
WHERE schemaname = 'public'
ORDER BY tablename;