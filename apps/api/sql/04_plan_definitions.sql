-- ============================================================
-- 04_plan_definitions.sql  —  Dynamic plan catalog
-- Run after 01_create.sql
-- ============================================================

CREATE TABLE IF NOT EXISTS plan_definitions (
  id           SERIAL       PRIMARY KEY,
  name         VARCHAR(32)  NOT NULL,
  label        VARCHAR(64)  NOT NULL,
  features     JSONB        NOT NULL DEFAULT '[]',
  max_subjects INTEGER,
  sort_order   INTEGER      NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS plan_definitions_name_unique ON plan_definitions(name);

-- Seed with the current hardcoded plan values
INSERT INTO plan_definitions (name, label, features, max_subjects, sort_order) VALUES
  ('starter',     'Starter', '["qr_attendance","score_sheets","pdf_export","two_fa","materials","posts"]',                                                                                                                   2,    0),
  ('pro',         'Pro',     '["qr_attendance","score_sheets","pdf_export","two_fa","materials","posts","notifications","quizzes","practical_activities"]',                                                                  NULL, 1),
  ('institution', 'Campus',  '["*"]',                                                                                                                                                                                       NULL, 2)
ON CONFLICT (name) DO NOTHING;
