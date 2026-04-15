CREATE TABLE sheet_versions (
  id                 SERIAL        PRIMARY KEY,
  sheet_id           INTEGER       NOT NULL REFERENCES score_sheets(id) ON DELETE CASCADE,
  assistant_id       INTEGER       NOT NULL REFERENCES assistants(id)   ON DELETE CASCADE,
  label              VARCHAR(200)  NOT NULL,
  snapshot           JSONB         NOT NULL,
  parent_version_id  INTEGER       NULL REFERENCES sheet_versions(id) ON DELETE SET NULL,
  is_full_snapshot   BOOLEAN       NOT NULL DEFAULT true,
  created_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
