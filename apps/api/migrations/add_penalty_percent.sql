-- Add penalty_percent column to quizzes table
ALTER TABLE quizzes
  ADD COLUMN IF NOT EXISTS "penaltyPercent" NUMERIC(5, 2) DEFAULT NULL;
