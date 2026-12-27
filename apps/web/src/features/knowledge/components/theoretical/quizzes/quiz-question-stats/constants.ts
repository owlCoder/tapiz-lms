import type { DiscriminationLabel, QuestionStatEntry } from "../../../../models/Quiz";

export const DIFFICULTY_VARIANTS = { easy: "success", medium: "warning", hard: "danger" } as const;

export const DIFFICULTY_LABEL_KEYS: Record<QuestionStatEntry["difficulty"], string> = {
  easy: "quiz.qstats.diffEasy",
  medium: "quiz.qstats.diffMedium",
  hard: "quiz.qstats.diffHard",
};

export const DISCRIMINATION_VARIANTS = { good: "success", fair: "warning", poor: "danger" } as const;

export const DISCRIMINATION_LABEL_KEYS: Record<DiscriminationLabel, string> = {
  good: "quiz.qstats.discrimGood",
  fair: "quiz.qstats.discrimFair",
  poor: "quiz.qstats.discrimPoor",
};
