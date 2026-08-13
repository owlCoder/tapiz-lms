import type { QuestionStatEntry } from "../../../../models/Quiz";

export interface QuizQuestionStatsProps {
  quizId: number;
  compact?: boolean;
}

export interface DifficultyBadgeProps {
  difficulty: QuestionStatEntry["difficulty"];
}

export interface DiscriminationBadgeProps {
  value: QuestionStatEntry["discrimination"];
  label: QuestionStatEntry["discriminationLabel"];
}

export interface ProgressBarProps {
  value: number;
}

export interface QuestionStatsTableProps {
  questions: QuestionStatEntry[];
  compact?: boolean;
}
