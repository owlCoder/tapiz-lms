-- =====================================================
-- 1. DROP old objects (case‑insensitive, safe)
-- =====================================================
DROP INDEX IF EXISTS idx_sheet_versions_sheet;
DROP TABLE IF EXISTS sheet_versions CASCADE;

-- =====================================================
-- 2. CREATE table with quoted camelCase names
-- =====================================================
CREATE TABLE sheet_versions (
  id                 SERIAL        PRIMARY KEY,
  sheet_id           INTEGER       NOT NULL,
  assistant_id       INTEGER       NOT NULL,
  label              VARCHAR(200)  NOT NULL,
  snapshot           JSONB         NOT NULL,
  "parentVersionId"  INTEGER       NULL,
  "isFullSnapshot"   BOOLEAN       NOT NULL DEFAULT true,
  "createdAt"        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- =====================================================
-- 3. Foreign keys (match @JoinColumn names)
-- =====================================================
ALTER TABLE sheet_versions
  ADD CONSTRAINT fk_sheet_versions_sheet
  FOREIGN KEY (sheet_id) REFERENCES score_sheets(id) ON DELETE CASCADE;

ALTER TABLE sheet_versions
  ADD CONSTRAINT fk_sheet_versions_assistant
  FOREIGN KEY (assistant_id) REFERENCES assistants(id) ON DELETE CASCADE;

-- =====================================================
-- 4. Index from @Index decorator
-- =====================================================
CREATE INDEX idx_sheet_versions_sheet 
  ON sheet_versions (sheet_id, "createdAt");