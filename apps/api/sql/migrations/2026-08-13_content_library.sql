-- Faculty content taxonomy and cross-product collections.
-- Additive only. Polymorphic references intentionally do not duplicate source content or cross the
-- tenant/control-plane FK boundary; source existence and faculty ownership are checked by service.
BEGIN;

CREATE TABLE IF NOT EXISTS faculty_content_taxonomies (
  id serial PRIMARY KEY,
  faculty_id integer NOT NULL,
  kind varchar(16) NOT NULL CHECK (kind IN ('tag', 'category')),
  name varchar(120) NOT NULL,
  archived_at timestamptz,
  created_by integer NOT NULL,
  updated_by integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_faculty_content_taxonomy_active_name
  ON faculty_content_taxonomies (faculty_id, kind, lower(btrim(name)))
  WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_faculty_content_taxonomy_scope
  ON faculty_content_taxonomies (faculty_id, kind, archived_at);

CREATE TABLE IF NOT EXISTS faculty_content_references (
  id serial PRIMARY KEY,
  faculty_id integer NOT NULL,
  content_type varchar(32) NOT NULL CHECK (content_type IN ('document', 'deck', 'form', 'material', 'quiz', 'practical_activity')),
  content_id integer NOT NULL,
  subject_id integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (faculty_id, content_type, content_id)
);
CREATE INDEX IF NOT EXISTS idx_faculty_content_reference_filter
  ON faculty_content_references (faculty_id, content_type, subject_id);

CREATE TABLE IF NOT EXISTS faculty_content_reference_taxonomies (
  reference_id integer NOT NULL REFERENCES faculty_content_references(id) ON DELETE CASCADE,
  taxonomy_id integer NOT NULL REFERENCES faculty_content_taxonomies(id) ON DELETE RESTRICT,
  PRIMARY KEY (reference_id, taxonomy_id)
);
CREATE INDEX IF NOT EXISTS idx_faculty_content_reference_taxonomies_taxonomy
  ON faculty_content_reference_taxonomies (taxonomy_id, reference_id);

CREATE TABLE IF NOT EXISTS faculty_content_collections (
  id serial PRIMARY KEY,
  faculty_id integer NOT NULL,
  owner_id integer NOT NULL,
  owner_role varchar(24) NOT NULL CHECK (owner_role IN ('assistant', 'faculty_manager')),
  scope varchar(16) NOT NULL CHECK (scope IN ('faculty', 'subject')),
  subject_id integer,
  title varchar(200) NOT NULL,
  description varchar(2000),
  state varchar(16) NOT NULL DEFAULT 'draft' CHECK (state IN ('draft', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  archived_at timestamptz,
  CHECK ((scope = 'faculty' AND subject_id IS NULL) OR (scope = 'subject' AND subject_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_faculty_content_collection_scope
  ON faculty_content_collections (faculty_id, state, scope, subject_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS faculty_content_collection_items (
  collection_id integer NOT NULL REFERENCES faculty_content_collections(id) ON DELETE CASCADE,
  reference_id integer NOT NULL REFERENCES faculty_content_references(id) ON DELETE RESTRICT,
  position integer NOT NULL CHECK (position >= 0),
  PRIMARY KEY (collection_id, reference_id),
  UNIQUE (collection_id, position)
);
CREATE INDEX IF NOT EXISTS idx_faculty_content_collection_items_reference
  ON faculty_content_collection_items (reference_id, collection_id);

COMMIT;
