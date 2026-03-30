-- Tabela: student_subjects
CREATE TABLE student_subjects (
  id           SERIAL      PRIMARY KEY,
  student_id   INTEGER     NOT NULL REFERENCES students(id),
  subject_id   INTEGER     NOT NULL REFERENCES subjects(id),
  "enrolledAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject_id)
);

CREATE INDEX idx_student_subjects_student_id ON student_subjects (student_id);
CREATE INDEX idx_student_subjects_subject_id ON student_subjects (subject_id);