import type { QuestionStatEntry } from "../../../../models/Quiz";

export interface DifficultyBadgeProps {
  difficulty: QuestionStatEntry["difficulty"];
}

export interface DiscriminationBadgeProps {
  value: QuestionStatEntry["discrimination"];
  label: QuestionStatEntry["discriminationLabel"];
}

export interface QuestionStatsTableProps {
  questions: QuestionStatEntry[];
}
