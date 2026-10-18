import type { DiscriminationLabel, QuestionStatEntry } from "../../../../models/Quiz";

export const DIFFICULTY_COLORS: Record<QuestionStatEntry["difficulty"], string> = {
  easy: "var(--color-good)",
  medium: "var(--color-warning)",
  hard: "var(--color-warn)",
};

export const DIFFICULTY_LABEL_KEYS: Record<QuestionStatEntry["difficulty"], string> = {
  easy: "quiz.qstats.diffEasy",
  medium: "quiz.qstats.diffMedium",
  hard: "quiz.qstats.diffHard",
};

export const DISCRIMINATION_COLORS: Record<DiscriminationLabel, string> = {
  good: "var(--color-good)",
  fair: "var(--color-warning)",
  poor: "var(--color-warn)",
};

export const DISCRIMINATION_LABEL_KEYS: Record<DiscriminationLabel, string> = {
  good: "quiz.qstats.discrimGood",
  fair: "quiz.qstats.discrimFair",
  poor: "quiz.qstats.discrimPoor",
};
