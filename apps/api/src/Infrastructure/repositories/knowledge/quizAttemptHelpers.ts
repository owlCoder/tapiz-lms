import { QuizAttempt } from "../../../Domain/models/knowledge/QuizAttempt";
import type { AttemptFocusEvent } from "../../../Domain/dto/knowledge/AttemptFocusEvent";
import { quizAttempts } from "../../db/schema";

export function rowToAttempt(row: typeof quizAttempts.$inferSelect): QuizAttempt {
  const a = Object.assign(new QuizAttempt(), row);
  a.questionOrder = (row.questionOrder as number[]) ?? [];
  a.optionOrders  = (row.optionOrders  as Record<number, number[]>) ?? {};
  a.draftAnswers  = (row.draftAnswers  as Record<number, number[]>) ?? {};
  // Lockdown fields (#41) are NOT NULL with defaults in the schema, but the coalesce keeps a row
  // read through a partial projection (or by code running against a database where the migration
  // has not landed yet) from producing `undefined` where the DTO promises a number and an array.
  a.focusLossCount = row.focusLossCount ?? 0;
  a.focusEvents    = (row.focusEvents as AttemptFocusEvent[]) ?? [];
  return a;
}

export function scoreAnswer(
  type: string,
  points: number,
  selected: number[],
  correctIds: number[],
): { isCorrect: boolean; earnedPoints: number } {
  if (type === "single" || type === "truefalse") {
    const isCorrect = selected.length === 1 && correctIds.includes(selected[0]);
    return { isCorrect, earnedPoints: isCorrect ? points : 0 };
  }
  const selectedSet = new Set(selected);
  const isCorrect = correctIds.length === selected.length && correctIds.every(id => selectedSet.has(id));
  return { isCorrect, earnedPoints: isCorrect ? points : 0 };
}
