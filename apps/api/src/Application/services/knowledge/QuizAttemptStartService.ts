import { Ok, resultErrorMessage, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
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
    private readonly questionRepo: IQuestionRepository,
  ) {}

  private static readonly DEFAULT_BANK_DRAW_COUNT = 10;

  // Bank-mode quizzes draw fresh from the bank (optionally tag-filtered) instead of a fixed
  // pre-selected pool. Never routed through the Valkey questions cache — that cache assumes
  // one frozen question set per quiz, which would freeze the first draw for every student.
  private async drawBankQuestions(quiz: QuizDetailDto): Promise<Result<QuestionDetailDto[]>> {
    const count = quiz.drawCount ?? QuizAttemptStartService.DEFAULT_BANK_DRAW_COUNT;
    const drawResult = await this.questionRepo.drawByBankAndTags(quiz.drawBankId!, quiz.drawTagIds ?? [], count);
    if (!drawResult.ok) return drawResult;
    const ids = drawResult.value.map((q) => q.id);
    return this.questionRepo.findQuestionsByIds(ids);
  }

  async loadQuiz(quizId: number): Promise<Result<QuizDetailDto>> {
    const cachedQuiz = await this.cachedQuiz(quizId);
    if (cachedQuiz) return Ok(cachedQuiz);

    const result = await this.quizReadRepo.findById(quizId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.QUIZ_NOT_FOUND);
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
    if (quiz.status !== "open") return ErrCode(MessageCode.QUIZ_NOT_AVAILABLE);
    const isBankMode = quiz.drawMode === "bank";

    // Count + active lookup + questions in parallel.
    // Questions are loaded eagerly because we need them if the active attempt is expired
    // (to score from draft) — the Valkey cache makes this a cheap read in the common case.
    // Bank-mode quizzes never use the fixed-pool questions cache (see drawBankQuestions).
    const [countResult, activeResult, questionsEager] = await Promise.all([
      this.quizAttemptRepo.countAttempts(quizId, studentId),
      this.quizAttemptRepo.findActiveAttempt(quizId, studentId),
      isBankMode ? Promise.resolve(null) : this.cachedQuestions(quizId),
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
            // Bank-mode has no fixed pool to rescore from — rebuild strictly from this
            // attempt's own snapshotted question ids (same snapshot fixed-mode uses too).
            const questionsForScoring = isBankMode
              ? await this.questionRepo.findQuestionsByIds(questionOrder).then((r) => (r.ok ? r.value : []))
              : questionsEager ?? [];
            const { totalScore, maxScore, answers } = scoreAttemptQuestions(
              quiz,
              questionsForScoring,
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

    // Resume existing active attempt — avoids duplicate key on re-open or double-tap.
    // Build student-safe DTO from cached quiz questions instead of issuing another DB read.
    if (active) {
      const { questionOrder, optionOrders } = getAttemptOrder(active);
      let resumeQuestions: QuestionDetailDto[];
      if (isBankMode) {
        // Bank-mode has no fixed pool — rebuild strictly from this attempt's own snapshotted ids.
        const r = await this.questionRepo.findQuestionsByIds(questionOrder);
        if (!r.ok) return r;
        resumeQuestions = r.value;
      } else if (questionsEager) {
        resumeQuestions = questionsEager;
      } else {
        const r = await this.quizReadRepo.findQuizQuestionsWithOptions(quizId);
        if (!r.ok) return r;
        resumeQuestions = r.value;
      }
      const expiresAt = getAttemptExpiryDate(active.startedAt, quiz.durationMinutes);
      return Ok({
        attemptId: active.id,
        quizId,
        title: quiz.title,
        durationMinutes: quiz.durationMinutes,
        questions: this.buildAttemptQuestions(resumeQuestions, questionOrder, optionOrders),
        startedAt: active.startedAt,
        expiresAt,
        draftAnswers: active.draftAnswers ?? {},
      });
    }

    if (!countResult.ok) return countResult;
    // Practice quizzes are self-study — retries are the point, so the attempt cap doesn't apply.
    if (!quiz.isPractice && countResult.value >= quiz.maxAttempts) return ErrCode(MessageCode.ATTEMPTS_EXHAUSTED);

    let questions: QuestionDetailDto[];
    if (isBankMode) {
      const drawResult = await this.drawBankQuestions(quiz);
      if (!drawResult.ok) return drawResult;
      questions = drawResult.value;
    } else if (questionsEager) {
      questions = questionsEager;
    } else {
      const r = await this.quizReadRepo.findQuizQuestionsWithOptions(quizId);
      if (!r.ok) return r;
      questions = r.value;
    }

    // If drawCount is set, randomly sample that many questions from the pool per attempt.
    // (Bank mode already drew exactly `count` questions from the bank, so the pool is used as-is.)
    const pool = !isBankMode && quiz.drawCount && quiz.drawCount < questions.length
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
