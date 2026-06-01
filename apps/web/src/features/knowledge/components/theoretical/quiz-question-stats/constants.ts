import type { DiscriminationLabel, QuestionStatEntry } from "../../../models/Quiz";

export const DIFFICULTY_COLORS: Record<QuestionStatEntry["difficulty"], string> = {
  easy: "var(--color-good)",
  medium: "var(--color-warn)",
  hard: "var(--color-danger, #f87171)",
};

export const DIFFICULTY_LABEL_KEYS: Record<QuestionStatEntry["difficulty"], string> = {
  easy: "quiz.qstats.diffEasy",
  medium: "quiz.qstats.diffMedium",
  hard: "quiz.qstats.diffHard",
};

export const DISCRIMINATION_COLORS: Record<DiscriminationLabel, string> = {
  good: "var(--color-good)",
  fair: "var(--color-warn)",
  poor: "var(--color-danger, #f87171)",
};

export const DISCRIMINATION_LABEL_KEYS: Record<DiscriminationLabel, string> = {
  good: "quiz.qstats.discrimGood",
  fair: "quiz.qstats.discrimFair",
  poor: "quiz.qstats.discrimPoor",
};
