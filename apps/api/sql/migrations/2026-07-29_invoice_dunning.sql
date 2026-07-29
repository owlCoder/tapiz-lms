-- 2026-07-29 — Opomene za neplaćene fakture (dunning), predlog #163.
--
-- Dodaje dve kolone na `billing.invoices`:
--
--   dunning_stage        — redni broj poslednje poslate opomene (0 = nijedna).
--                          Namerno stage, a NE timestamp poslednje poruke: opomene idu po
--                          fiksnom rasporedu (7 / 14 / 30 dana posle valute) i svaki nivo sme
--                          da ode tačno jednom. Uz stage, ponovno pokretanje cron-a istog dana
--                          ne šalje istu opomenu dvaput, a preskočen dan ne "proguta" nivo.
--   dunning_last_sent_at — kada je poslednja opomena zaista poslata (dijagnostika/podrška).
--
-- Obe kolone su aditivne sa DEFAULT-om, pa postojeći redovi ostaju validni: sve zatečene
-- fakture kreću od stage 0 i ući će u raspored tek ako su i dalje neplaćene i van valute.
--
-- Bezbedno za ponovno pokretanje (IF NOT EXISTS).

ALTER TABLE billing.invoices
  ADD COLUMN IF NOT EXISTS dunning_stage integer NOT NULL DEFAULT 0;

ALTER TABLE billing.invoices
  ADD COLUMN IF NOT EXISTS dunning_last_sent_at timestamptz;

-- Cron traži samo izdate, neplaćene fakture kojima je prošla valuta. Parcijalni indeks drži
-- pretragu jeftinom bez obzira na to koliko plaćenih faktura se nagomila kroz godine.
CREATE INDEX IF NOT EXISTS idx_invoices_dunning_due
  ON billing.invoices (due_date, dunning_stage)
  WHERE status = 'issued' AND paid_at IS NULL;
