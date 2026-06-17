import { Ok, Err, resultErrorMessage, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { AttemptQuestionDto, QuizAttemptStartDto, QuizDetailDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { QuestionDetailDto } from "../../../Domain/dto/knowledge/QuestionBankDto";
import type { QuizAttempt } from "../../../Domain/models/QuizAttempt";
import { shuffle } from "./quizScoringHelper";
import { cacheWithFallback } from "../../../Infrastructure/cache/cacheWithFallback";
import { QUIZ_CACHE_TTL_S, quizDetailKey, quizQuestionsKey } from "../../../Infrastructure/cache/quizCacheKeys";
import { bufferSubmission, isSubmissionCommitted } from "../../../Infrastructure/cache/quizSubmitBuffer";
import { getAppLogger } from "../../../Infrastructure/logging/appLogger";
import {
  buildDraftSubmitDto,
  getAttemptExpiryDate,
  getAttemptOrder,
  hasAttemptExpired,
  scoreAttemptQuestions,
} from "./quizAttemptHelpers";

export class QuizAttemptStartService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly quizAttemptRepo: IQuizAttemptRepository,
  ) {}

  async loadQuiz(quizId: number): Promise<Result<QuizDetailDto>> {
    const cachedQuiz = await this.cachedQuiz(quizId);
    if (cachedQuiz) return Ok(cachedQuiz);

    const result = await this.quizReadRepo.findById(quizId);
    if (!result.ok) return result;
    if (!result.value) return Err("Kviz nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async cachedQuiz(quizId: number): Promise<QuizDetailDto | null> {
    return cacheWithFallback({
      key: quizDetailKey(quizId),
      ttlSeconds: QUIZ_CACHE_TTL_S,
      fetch: () => this.quizReadRepo.findById(quizId).then(r => { if (!r.ok) throw new Error(resultErrorMessage(r.error)); return r.value!; }),
    }).catch(() => null);
  }

  async cachedQuestions(quizId: number): Promise<QuestionDetailDto[] | null> {
    return cacheWithFallback({
      key: quizQuestionsKey(quizId),
      ttlSeconds: QUIZ_CACHE_TTL_S,
      fetch: () => this.quizReadRepo.findQuizQuestionsWithOptions(quizId).then(r => { if (!r.ok) throw new Error(resultErrorMessage(r.error)); return r.value; }),
    }).catch(() => null);
  }

  buildAttemptQuestions(
    questions: QuestionDetailDto[],
    questionOrder: number[],
    optionOrders: Record<number, number[]>,
  ): AttemptQuestionDto[] {
    const questionById = new Map(questions.map((question) => [question.id, question]));

    return questionOrder.flatMap((questionId) => {
      const question = questionById.get(questionId);
      if (!question) return [];

      const optionOrder = optionOrders[questionId] ?? [];
      const options = optionOrder.length > 0
        ? optionOrder
            .map((optionId) => question.options.find((option) => option.id === optionId))
            .filter((option): option is QuestionDetailDto["options"][number] => Boolean(option))
        : question.options;

      return [{
        id: question.id,
        text: question.text,
        type: question.type,
        points: question.points,
        options: options.map((option) => ({ id: option.id, text: option.text, position: option.position })),
      }];
    });
  }

  saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>> {
    return this.quizAttemptRepo.saveDraft(attemptId, studentId, answers);
  }

  async startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>> {
    const quizResult = await this.loadQuiz(quizId);
    if (!quizResult.ok) return quizResult;
    const quiz = quizResult.value;
    if (quiz.status !== "open") return Err("Kviz nije trenutno dostupan", StatusByCode[ErrorCode.FORBIDDEN]);

    // Count + active lookup + questions in parallel.
    // Questions are loaded eagerly because we need them if the active attempt is expired
    // (to score from draft) — the Valkey cache makes this a cheap read in the common case.
    const [countResult, activeResult, questionsEager] = await Promise.all([
      this.quizAttemptRepo.countAttempts(quizId, studentId),
      this.quizAttemptRepo.findActiveAttempt(quizId, studentId),
      this.cachedQuestions(quizId),
    ]);
    if (!activeResult.ok) return activeResult;

    // If the active attempt has run past its duration, score it from the student's saved draft
    // and buffer it — same path as a real submission. Falls back to score-0 only if scoring fails
    // or the attempt was already committed by a parallel flush.
    let active = activeResult.value;
    if (active && hasAttemptExpired(active.startedAt, quiz.durationMinutes)) {
        let scoredFromDraft = false;
        try {
          const alreadyDone = await isSubmissionCommitted(active.id);
          if (!alreadyDone) {
            const { questionOrder } = getAttemptOrder(active);
            const { totalScore, maxScore, answers } = scoreAttemptQuestions(
              quiz,
              questionsEager ?? [],
              questionOrder,
              buildDraftSubmitDto(active.draftAnswers as Record<number, number[]> | null),
            );
            const counterTtlSeconds = 72 * 3600;
            await bufferSubmission(
              {
                attemptId:     active.id,
                studentId,
                quizId,
                score:         totalScore,
                maxScore,
                answers,
                scoreColumnId: quiz.scoreColumnId ?? null,
                submittedAt:   new Date().toISOString(),
              },
              counterTtlSeconds,
            );
            scoredFromDraft = true;
          }
        } catch {
          getAppLogger().warn("[QuizAttemptStartService.startAttempt] draft scoring failed, falling back to score-0");
        }
        if (!scoredFromDraft) {
          const expireResult = await this.quizAttemptRepo.autoSubmitExpiredAttempt(active.id);
          if (!expireResult.ok) return expireResult;
        }
        active = null;
    }

    let questions = questionsEager;
    if (!questions) {
      const r = await this.quizReadRepo.findQuizQuestionsWithOptions(quizId);
      if (!r.ok) return r;
      questions = r.value;
    }

    // Resume existing active attempt — avoids duplicate key on re-open or double-tap.
    // Build student-safe DTO from cached quiz questions instead of issuing another DB read.
    if (active) {
      const { questionOrder, optionOrders } = getAttemptOrder(active);
      const expiresAt = getAttemptExpiryDate(active.startedAt, quiz.durationMinutes);
      return Ok({
        attemptId: active.id,
        quizId,
        title: quiz.title,
        durationMinutes: quiz.durationMinutes,
        questions: this.buildAttemptQuestions(questions, questionOrder, optionOrders),
        startedAt: active.startedAt,
        expiresAt,
        draftAnswers: active.draftAnswers ?? {},
      });
    }

    if (!countResult.ok) return countResult;
    if (countResult.value >= quiz.maxAttempts) return Err("Iskoristili ste sve pokušaje za ovaj kviz", StatusByCode[ErrorCode.FORBIDDEN]);

    // If drawCount is set, randomly sample that many questions from the pool per attempt.
    const pool = quiz.drawCount && quiz.drawCount < questions.length
      ? shuffle(questions.map(q => q.id)).slice(0, quiz.drawCount)
      : questions.map(q => q.id);
    const questionOrder = quiz.shuffleQuestions ? shuffle(pool) : pool;
    const optionOrders: Record<number, number[]> = {};
    for (const q of questions) {
      optionOrders[q.id] = quiz.shuffleOptions ? shuffle(q.options.map(o => o.id)) : q.options.map(o => o.id);
    }

    const createResult = await this.quizAttemptRepo.createAttempt(quizId, studentId, questionOrder, optionOrders, quiz.durationMinutes);
    let attempt: QuizAttempt;
    if (!createResult.ok) {
      // Concurrent start (double-tap, React strict mode) — another request won the insert race.
      // Recover by resuming the attempt that was just created.
      if (createResult.statusCode === 409) {
        const raced = await this.quizAttemptRepo.findActiveAttempt(quizId, studentId);
        if (raced.ok && raced.value) { attempt = raced.value; }
        else return createResult;
      } else {
        return createResult;
      }
    } else {
      attempt = createResult.value;
    }

    const finalQuestionOrder = (attempt.questionOrder as number[]) ?? questionOrder;
    const finalOptionOrders = (attempt.optionOrders as Record<number, number[]>) ?? optionOrders;
    const expiresAt = getAttemptExpiryDate(attempt.startedAt, quiz.durationMinutes);

    return Ok({
      attemptId: attempt.id,
      quizId,
      title: quiz.title,
      durationMinutes: quiz.durationMinutes,
      questions: this.buildAttemptQuestions(questions, finalQuestionOrder, finalOptionOrders),
      startedAt: attempt.startedAt,
      expiresAt,
      draftAnswers: attempt.draftAnswers ?? {},
    });
  }
}
