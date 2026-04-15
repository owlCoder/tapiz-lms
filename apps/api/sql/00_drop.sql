-- Brisanje svih tabela (obrnut redosled od kreiranja zbog FK zavisnosti)
DROP TABLE IF EXISTS form_responses   CASCADE;
DROP TABLE IF EXISTS form_questions   CASCADE;
DROP TABLE IF EXISTS forms            CASCADE;
DROP TABLE IF EXISTS twofa_codes      CASCADE;
DROP TABLE IF EXISTS score_cells      CASCADE;
DROP TABLE IF EXISTS score_rows       CASCADE;
DROP TABLE IF EXISTS score_columns    CASCADE;
DROP TABLE IF EXISTS score_sheets     CASCADE;
DROP TABLE IF EXISTS notifications    CASCADE;
DROP TABLE IF EXISTS subject_assistants CASCADE;
DROP TABLE IF EXISTS student_subjects CASCADE;
DROP TABLE IF EXISTS attendances      CASCADE;
DROP TABLE IF EXISTS sessions         CASCADE;
DROP TABLE IF EXISTS subjects         CASCADE;
DROP TABLE IF EXISTS students         CASCADE;
DROP TABLE IF EXISTS assistants       CASCADE;
DROP TABLE IF EXISTS sheet_versions   CASCADE;
