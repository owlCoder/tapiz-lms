ALTER TABLE quizzes
  ADD COLUMN IF NOT EXISTS "drawCount" INTEGER;

CREATE UNIQUE INDEX IF NOT EXISTS uq_quiz_attempt_active
  ON quiz_attempts (quiz_id, student_id)
  WHERE "submittedAt" IS NULL;
