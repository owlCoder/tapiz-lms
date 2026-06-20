-- ============================================================
-- 05_billing_license_on_paid.sql  —  LEGACY MIGRACIJA (samo stare baze)
-- Faktura više ne zahteva postojeću licencu: bira instituciju + plan,
-- a licenca se KREIRA i aktivira tek pri markPaid (kad legnu pare).
-- Pokrenuti SAMO ako je STARI 04_billing.sql (pre ove izmene) već primenjen.
-- NA SVEŽOJ BAZI NE POKRETATI: aktuelni 04_billing.sql već uključuje ove izmene
-- (license_id NULL + plan/duration_days + FK SET NULL), pa je ovo no-op/redundant.
-- ============================================================

-- license_id postaje opcioni (NULL dok faktura nije plaćena)
ALTER TABLE billing.invoices ALTER COLUMN license_id DROP NOT NULL;

-- spec licence koja će nastati pri plaćanju
ALTER TABLE billing.invoices ADD COLUMN IF NOT EXISTS plan          VARCHAR(32);
ALTER TABLE billing.invoices ADD COLUMN IF NOT EXISTS duration_days INTEGER;

-- FK ON DELETE menjamo RESTRICT -> SET NULL (ako je constraint imenovan podrazumevano)
DO $$
DECLARE fk_name TEXT;
BEGIN
  SELECT conname INTO fk_name
  FROM pg_constraint
  WHERE conrelid = 'billing.invoices'::regclass
    AND contype = 'f'
    AND confrelid = 'public.licenses'::regclass
  LIMIT 1;
  IF fk_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE billing.invoices DROP CONSTRAINT %I', fk_name);
  END IF;
  ALTER TABLE billing.invoices
    ADD CONSTRAINT invoices_license_id_fkey
    FOREIGN KEY (license_id) REFERENCES public.licenses(id) ON DELETE SET NULL;
END $$;
