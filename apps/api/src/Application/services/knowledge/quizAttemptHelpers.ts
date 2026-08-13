import type { QuizSubmitDto, QuizDetailDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { QuestionDetailDto } from "../../../Domain/dto/knowledge/QuestionBankDto";
import type { QuizAttempt } from "../../../Domain/models/knowledge/QuizAttempt";
import { scoreSubmission } from "./quizScoringHelper";

export function getAttemptExpiryDate(startedAt: Date, durationMinutes: number | null): Date | null {
  return durationMinutes ? new Date(startedAt.getTime() + durationMinutes * 60_000) : null;
}

export function hasAttemptExpired(startedAt: Date, durationMinutes: number | null, now = Date.now()): boolean {
  if (!durationMinutes) return false;
  return now >= startedAt.getTime() + durationMinutes * 60_000;
}

export function buildDraftSubmitDto(draftAnswers: Record<number, number[]> | null | undefined): QuizSubmitDto {
  const draftRecord = (draftAnswers ?? {}) as Record<number, number[]>;
  return {
    answers: Object.entries(draftRecord).map(([questionId, selectedOptions]) => ({
      questionId: Number(questionId),
      selectedOptions: Array.isArray(selectedOptions) ? selectedOptions : [],
    })),
  };
}

export function scoreAttemptQuestions(
  quiz: Pick<QuizDetailDto, "penaltyPercent">,
  questions: QuestionDetailDto[],
  questionOrder: number[],
  dto: QuizSubmitDto,
) {
  const drawnIds = new Set(questionOrder);
  const drawnQuestions = questions.filter((question) => drawnIds.has(question.id));
  const penaltyFactor = quiz.penaltyPercent != null ? quiz.penaltyPercent / 100 : 0;
  return scoreSubmission(drawnQuestions, dto, penaltyFactor);
}

export function buildCounterTtlSeconds(closesAt: string | Date | null): number {
  if (!closesAt) return 72 * 3600;
  const closeTime = closesAt instanceof Date ? closesAt.getTime() : new Date(closesAt).getTime();
  return Math.max(72 * 3600, Math.ceil((closeTime - Date.now()) / 1000) + 24 * 3600);
}

export function getAttemptOrder(attempt: Pick<QuizAttempt, "questionOrder" | "optionOrders">) {
  return {
    questionOrder: (attempt.questionOrder as number[]) ?? [],
    optionOrders: (attempt.optionOrders as Record<number, number[]>) ?? {},
  };
}
