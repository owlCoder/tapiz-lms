import { QuizAttempt } from "../../../Domain/models/knowledge/QuizAttempt";
import { cacheKey } from "../../../shared/cacheKey";

// Attempt questions are fixed at creation time — safe to cache until submit/expire.
export const ATTEMPT_QUESTIONS_TTL_S = 24 * 3600;
// Draft TTL: max quiz duration (4h) + 1h buffer so late submissions still find the draft.
export const DRAFT_TTL_S = 5 * 3600;
// Meta TTL is set dynamically per attempt: durationMinutes + 2h, or 24h for open-ended quizzes.
export const ATTEMPT_META_TTL_DEFAULT_S = 24 * 3600;

export const attemptQuestionsKey = (attemptId: number) => cacheKey("attempt", attemptId, "questions");
// studentId is part of the key so that one student cannot overwrite another student's draft.
export const attemptDraftKey = (attemptId: number, studentId: number) => cacheKey("attempt", attemptId, "draft", studentId);
export const attemptMetaKey = (attemptId: number) => cacheKey("attempt", attemptId, "meta");

export interface AttemptMeta {
  studentId: number;
  quizId: number;
  questionOrder: number[];
  optionOrders: Record<number, number[]>;
  startedAt: string;
}

export function metaToAttempt(meta: AttemptMeta, attemptId: number): QuizAttempt {
  const attempt = new QuizAttempt();
  attempt.id = attemptId;
  attempt.student_id = meta.studentId;
  attempt.quiz_id = meta.quizId;
  attempt.questionOrder = meta.questionOrder;
  attempt.optionOrders = meta.optionOrders;
  attempt.startedAt = new Date(meta.startedAt);
  attempt.submittedAt = null;
  attempt.score = null;
  attempt.maxScore = null;
  attempt.draftAnswers = {};
  return attempt;
}

export function isDuplicateKeyError(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  if ("code" in err && (err as { code: string }).code === "23505") return true;
  if ("cause" in err) return isDuplicateKeyError((err as { cause: unknown }).cause);
  return false;
}
