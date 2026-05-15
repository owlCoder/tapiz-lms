-- Migration: add materials and material_attachments tables

CREATE TABLE IF NOT EXISTS materials (
  id           SERIAL PRIMARY KEY,
  title        VARCHAR(300) NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  folder       VARCHAR(200) NOT NULL DEFAULT '',
  subject_id   INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  assistant_id INTEGER NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_materials_subject        ON materials (subject_id);
CREATE INDEX IF NOT EXISTS idx_materials_subject_folder ON materials (subject_id, folder);
CREATE INDEX IF NOT EXISTS idx_materials_assistant      ON materials (assistant_id);

CREATE TABLE IF NOT EXISTS material_attachments (
  id            SERIAL PRIMARY KEY,
  material_id   INTEGER NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  "fileId"      VARCHAR(512) NOT NULL,
  "fileName"    VARCHAR(300) NOT NULL,
  "mimeType"    VARCHAR(127) NOT NULL DEFAULT 'application/octet-stream',
  size          INTEGER NOT NULL DEFAULT 0,
  "uploadedAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_material_attachments_material ON material_attachments (material_id);
