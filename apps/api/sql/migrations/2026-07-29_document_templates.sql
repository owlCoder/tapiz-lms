-- ============================================================================
-- document_templates — faculty-authored document templates ("save as template").
--
-- Complements the built-in starter templates, which are hardcoded in the web app
-- (apps/web/src/features/documents/templates/documentTemplates.ts) and ship with
-- the product. This table holds user-created ones: an assistant saves a document
-- they already wrote so colleagues at the same faculty can start from it.
--
-- faculty_id is intentionally NOT a foreign key. It mirrors assistants."facultyId",
-- which is also a bare integer: faculties belong to the institution registry (a
-- control-plane domain) while documents are tenant data, and the tenancy rules in
-- apps/api/CLAUDE.md forbid new SQL that joins across that boundary.
--
-- created_by uses ON DELETE SET NULL rather than CASCADE: a template outlives its
-- author, and removing a departing colleague's account must not delete the
-- faculty's shared library.
--
-- Additive and IF NOT EXISTS throughout: safe to re-run, touches no existing rows.
-- Mirrors documentTemplates in src/Infrastructure/db/schema/document.schema.ts.
-- ============================================================================

CREATE TABLE IF NOT EXISTS document_templates (
  id            SERIAL PRIMARY KEY,
  faculty_id    INTEGER NOT NULL,
  name          VARCHAR(200) NOT NULL,
  description   VARCHAR(500),
  content       JSONB NOT NULL DEFAULT '{"type":"doc","content":[]}'::jsonb,
  header_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  footer_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  page_config   JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by    INTEGER REFERENCES assistants(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_document_templates_faculty
  ON document_templates (faculty_id);

-- One template name per faculty: the gallery lists them by name, so duplicates
-- would be indistinguishable to the person picking one.
CREATE UNIQUE INDEX IF NOT EXISTS document_templates_faculty_name_unique
  ON document_templates (faculty_id, name);
