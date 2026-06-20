-- ============================================================
-- 04_billing.sql  —  Billing domen (B2B PDV fakture)
-- Izolovan `billing` schema (ne `public` sa studentima).
-- Novac je BIGINT u minor jedinicama (para; 100 para = 1 RSD) — nikad float.
-- Run posle 01_create.sql / 02_indexes.sql (treba public.licenses, public.super_admins).
-- KANONSKO/FINALNO stanje: tabela već uključuje izmene iz 05 (license_id NULL +
-- plan/duration_days + FK ON DELETE SET NULL). Na svežoj bazi 05 NE treba pokretati.
-- ============================================================

-- ── enum dopuna: billing audit akcije ────────────────────────
-- Kanonski izvor je sad 01_create.sql (enum audit_action već sadrži ove vrednosti).
-- Ovi ALTER-i su IF NOT EXISTS → no-op na svežoj bazi, ali drže 04 pokretljivim i
-- nad starijom bazom čiji enum ih još nema.
-- ALTER TYPE ... ADD VALUE ne sme unutar transakcije; svaki kao zaseban statement.
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'invoice_created';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'invoice_updated';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'invoice_issued';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'invoice_paid';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'invoice_voided';

-- ── schema ───────────────────────────────────────────────────
CREATE SCHEMA IF NOT EXISTS billing;

-- ── billing.invoices ─────────────────────────────────────────
CREATE TABLE billing.invoices (
  id                     SERIAL        PRIMARY KEY,
  number                 VARCHAR(32),                                  -- NULL dok je nacrt
  status                 VARCHAR(16)   NOT NULL DEFAULT 'draft',
  -- NULL dok faktura nije plaćena — licenca se kreira/aktivira na markPaid.
  license_id             INTEGER       REFERENCES public.licenses(id) ON DELETE SET NULL,
  bound_type             VARCHAR(24),
  bound_id               INTEGER,
  plan                   VARCHAR(32),
  duration_days          INTEGER,

  -- kupac (snapshot)
  buyer_name             TEXT,
  buyer_legal_name       TEXT,
  buyer_address          TEXT,
  buyer_city             TEXT,
  buyer_country          TEXT                   DEFAULT 'Serbia',
  buyer_pib              VARCHAR(16),
  buyer_vat_id           VARCHAR(24),
  buyer_registration_no  VARCHAR(32),
  buyer_email            TEXT,

  -- prodavac (snapshot)
  seller_snapshot        JSONB,

  -- novac (minor jedinice)
  currency               VARCHAR(3)    NOT NULL DEFAULT 'RSD',
  subtotal_minor         BIGINT        NOT NULL DEFAULT 0,
  vat_rate_bps           INTEGER       NOT NULL DEFAULT 2000,          -- 2000 = 20.00%
  vat_minor              BIGINT        NOT NULL DEFAULT 0,
  total_minor            BIGINT        NOT NULL DEFAULT 0,

  -- datumi (NULL dok je nacrt)
  issue_date             DATE,
  supply_date            DATE,
  due_date               DATE,

  pdf_storage_key        TEXT,
  paid_at                TIMESTAMPTZ,
  payment_ref            TEXT,

  void_reason            TEXT,
  voided_at              TIMESTAMPTZ,
  credit_note_of_id      INTEGER       REFERENCES billing.invoices(id) ON DELETE SET NULL,

  notes                  TEXT,
  issued_by              INTEGER       REFERENCES public.super_admins(id) ON DELETE SET NULL,
  created_at             TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  -- invarijante (defense in depth — servis ih ionako forsira pre izdavanja)
  CONSTRAINT invoices_totals_consistent CHECK (subtotal_minor + vat_minor = total_minor),
  CONSTRAINT invoices_status_valid      CHECK (status IN ('draft','issued','paid','void')),
  CONSTRAINT invoices_number_when_issued CHECK (number IS NOT NULL OR status = 'draft')
);

-- broj jedinstven kad postoji (nacrti nemaju broj) — gap-free sekvenca
CREATE UNIQUE INDEX invoices_number_unique ON billing.invoices(number) WHERE number IS NOT NULL;
CREATE INDEX idx_invoices_status  ON billing.invoices(status);
CREATE INDEX idx_invoices_license ON billing.invoices(license_id);
CREATE INDEX idx_invoices_bound   ON billing.invoices(bound_type, bound_id);

-- ── billing.invoice_lines ────────────────────────────────────
CREATE TABLE billing.invoice_lines (
  id                   SERIAL   PRIMARY KEY,
  invoice_id           INTEGER  NOT NULL REFERENCES billing.invoices(id) ON DELETE CASCADE,
  description          TEXT     NOT NULL,
  quantity             INTEGER  NOT NULL DEFAULT 1,
  unit_price_minor     BIGINT   NOT NULL,
  line_subtotal_minor  BIGINT   NOT NULL,
  vat_rate_bps         INTEGER  NOT NULL DEFAULT 2000,
  line_vat_minor       BIGINT   NOT NULL,
  line_total_minor     BIGINT   NOT NULL,
  sort_order           INTEGER  NOT NULL DEFAULT 0
);

CREATE INDEX idx_invoice_lines_invoice ON billing.invoice_lines(invoice_id);

-- ── billing.invoice_number_seq ───────────────────────────────
-- Per-godina brojač; upsert (ON CONFLICT) serijalizuje konkurentne izdavaoce.
CREATE TABLE billing.invoice_number_seq (
  year      INTEGER  PRIMARY KEY,
  last_seq  INTEGER  NOT NULL DEFAULT 0
);
