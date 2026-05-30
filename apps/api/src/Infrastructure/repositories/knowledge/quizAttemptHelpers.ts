import { QuizAttempt } from "../../../Domain/models/QuizAttempt";
import { quizAttempts } from "../../db/schema";

export function rowToAttempt(row: typeof quizAttempts.$inferSelect): QuizAttempt {
  const a = Object.assign(new QuizAttempt(), row);
  a.questionOrder = (row.questionOrder as number[]) ?? [];
  a.optionOrders  = (row.optionOrders  as Record<number, number[]>) ?? {};
  a.draftAnswers  = (row.draftAnswers  as Record<number, number[]>) ?? {};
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
