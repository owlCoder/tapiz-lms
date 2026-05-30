import type { QuestionStatEntry } from "../../../models/Quiz";

export const DIFFICULTY_COLORS: Record<QuestionStatEntry["difficulty"], string> = {
  easy: "var(--color-good)",
  medium: "var(--color-warn)",
  hard: "var(--color-danger, #f87171)",
};

export const DIFFICULTY_LABELS: Record<QuestionStatEntry["difficulty"], string> = {
  easy: "Lako",
  medium: "Srednje",
  hard: "Teško",
};
