-- ============================================================================
-- Documents feature (v1): folders, documents, shares + assistants.last_shared_seen_at
-- ============================================================================

ALTER TABLE assistants
  ADD COLUMN IF NOT EXISTS last_shared_seen_at timestamptz NULL;

CREATE TABLE IF NOT EXISTS document_folders (
  id           serial PRIMARY KEY,
  subject_id   integer NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  parent_id    integer NULL REFERENCES document_folders(id) ON DELETE CASCADE,
  name         varchar(200) NOT NULL,
  assistant_id integer NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  sort_order   integer NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_document_folders_subject   ON document_folders(subject_id);
CREATE INDEX IF NOT EXISTS idx_document_folders_parent    ON document_folders(parent_id);
CREATE INDEX IF NOT EXISTS idx_document_folders_assistant ON document_folders(assistant_id);

CREATE TABLE IF NOT EXISTS documents (
  id                      serial PRIMARY KEY,
  title                   varchar(300) NOT NULL,
  subject_id              integer NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  folder_id               integer NULL REFERENCES document_folders(id) ON DELETE SET NULL,
  owner_assistant_id      integer NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  content                 jsonb NOT NULL DEFAULT '{"type":"doc","content":[]}'::jsonb,
  header_config           jsonb NOT NULL DEFAULT '{}'::jsonb,
  footer_config           jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order              integer NOT NULL DEFAULT 0,
  editing_session_id      uuid NULL,
  editing_by_assistant_id integer NULL REFERENCES assistants(id) ON DELETE SET NULL,
  editing_expires_at      timestamptz NULL,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_documents_subject         ON documents(subject_id);
CREATE INDEX IF NOT EXISTS idx_documents_folder          ON documents(folder_id);
CREATE INDEX IF NOT EXISTS idx_documents_owner           ON documents(owner_assistant_id);
CREATE INDEX IF NOT EXISTS idx_documents_editing_expires ON documents(editing_expires_at);

CREATE TABLE IF NOT EXISTS document_shares (
  id           serial PRIMARY KEY,
  document_id  integer NULL REFERENCES documents(id) ON DELETE CASCADE,
  folder_id    integer NULL REFERENCES document_folders(id) ON DELETE CASCADE,
  assistant_id integer NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  permission   varchar(8) NOT NULL,
  shared_by    integer NOT NULL REFERENCES assistants(id) ON DELETE CASCADE,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT document_shares_target_check CHECK ((document_id IS NOT NULL) <> (folder_id IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS document_shares_document_assistant_unique ON document_shares(document_id, assistant_id);
CREATE UNIQUE INDEX IF NOT EXISTS document_shares_folder_assistant_unique   ON document_shares(folder_id, assistant_id);
CREATE INDEX IF NOT EXISTS idx_document_shares_assistant ON document_shares(assistant_id);
