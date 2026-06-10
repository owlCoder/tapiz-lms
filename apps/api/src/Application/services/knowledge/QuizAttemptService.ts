import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import type { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import type { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import type { AttemptQuestionDto, QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto, QuizDetailDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { QuestionDetailDto } from "../../../Domain/dto/knowledge/QuestionBankDto";
import type { QuizAttempt } from "../../../Domain/models/QuizAttempt";
import type { IQuizAttemptService } from "../../../Domain/services/knowledge/IQuizAttemptService";
import { scoreSubmission, toAttemptResultDto, shuffle } from "./quizScoringHelper";
import { cacheWithFallback } from "../../../Infrastructure/cache/cacheWithFallback";
import { QUIZ_CACHE_TTL_S, quizDetailKey, quizQuestionsKey } from "../../../Infrastructure/cache/quizCacheKeys";
import { bufferSubmission } from "../../../Infrastructure/cache/quizSubmitBuffer";
import { getAppLogger } from "../../../Infrastructure/logging/appLogger";
import { isSubmissionCommitted } from "../../../Infrastructure/cache/quizSubmitBuffer";

export class QuizAttemptService implements IQuizAttemptService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly quizAttemptRepo: IQuizAttemptRepository,
    private readonly scoreColumnRepo: IScoreColumnRepository,
    private readonly scoreRowRepo: IScoreRowRepository,
    private readonly scoreCellRepo: IScoreCellRepository,
  ) {}

  private async _cachedQuiz(quizId: number): Promise<QuizDetailDto | null> {
    return cacheWithFallback({
      key: quizDetailKey(quizId),
      ttlSeconds: QUIZ_CACHE_TTL_S,
      fetch: () => this.quizReadRepo.findById(quizId).then(r => { if (!r.ok) throw new Error(r.error); return r.value!; }),
    }).catch(() => null);
  }

  private async _cachedQuestions(quizId: number): Promise<QuestionDetailDto[] | null> {
    return cacheWithFallback({
      key: quizQuestionsKey(quizId),
      ttlSeconds: QUIZ_CACHE_TTL_S,
      fetch: () => this.quizReadRepo.findQuizQuestionsWithOptions(quizId).then(r => { if (!r.ok) throw new Error(r.error); return r.value; }),
    }).catch(() => null);
  }


  private _buildAttemptQuestions(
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

  async startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>> {
    const cachedQuiz = await this._cachedQuiz(quizId);

    // Fall back to DB if Valkey missed — rare (cold start or eviction)
    let quiz = cachedQuiz;
    if (!quiz) {
      const r = await this.quizReadRepo.findById(quizId);
      if (!r.ok) return r;
      if (!r.value) return Err("Kviz nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      quiz = r.value;
    }
    if (quiz.status !== "open") return Err("Kviz nije trenutno dostupan", StatusByCode[ErrorCode.FORBIDDEN]);

    // Count + active lookup + questions in parallel.
    // Questions are loaded eagerly because we need them if the active attempt is expired
    // (to score from draft) — the Valkey cache makes this a cheap read in the common case.
    const [countResult, activeResult, questionsEager] = await Promise.all([
      this.quizAttemptRepo.countAttempts(quizId, studentId),
      this.quizAttemptRepo.findActiveAttempt(quizId, studentId),
      this._cachedQuestions(quizId),
    ]);
    if (!activeResult.ok) return activeResult;

    // If the active attempt has run past its duration, score it from the student's saved draft
    // and buffer it — same path as a real submission. Falls back to score-0 only if scoring fails
    // or the attempt was already committed by a parallel flush.
    let active = activeResult.value;
    if (active && quiz.durationMinutes) {
      const expiresAtMs = active.startedAt.getTime() + quiz.durationMinutes * 60_000;
      if (Date.now() >= expiresAtMs) {
        let scoredFromDraft = false;
        try {
          const alreadyDone = await isSubmissionCommitted(active.id);
          if (!alreadyDone) {
            const qs = questionsEager ?? [];
            const drawnIds = new Set(active.questionOrder as number[]);
            const drawnQuestions = qs.filter(q => drawnIds.has(q.id));
            const draftRecord = (active.draftAnswers ?? {}) as Record<number, number[]>;
            const draftDto = {
              answers: Object.entries(draftRecord).map(([qId, opts]) => ({
                questionId: Number(qId),
                selectedOptions: Array.isArray(opts) ? opts : [],
              })),
            };
            const penaltyFactor = quiz.penaltyPercent != null ? quiz.penaltyPercent / 100 : 0;
            const { totalScore, maxScore, answers } = scoreSubmission(drawnQuestions, draftDto, penaltyFactor);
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
          getAppLogger().warn("[QuizAttemptService.startAttempt] draft scoring failed, falling back to score-0");
        }
        if (!scoredFromDraft) {
          const expireResult = await this.quizAttemptRepo.autoSubmitExpiredAttempt(active.id);
          if (!expireResult.ok) return expireResult;
        }
        active = null;
      }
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
      const questionOrder = (active.questionOrder as number[]) ?? [];
      const optionOrders = (active.optionOrders as Record<number, number[]>) ?? {};
      const expiresAt = quiz.durationMinutes ? new Date(active.startedAt.getTime() + quiz.durationMinutes * 60_000) : null;
      return Ok({
        attemptId: active.id,
        quizId,
        title: quiz.title,
        durationMinutes: quiz.durationMinutes,
        questions: this._buildAttemptQuestions(questions, questionOrder, optionOrders),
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
    const expiresAt = quiz.durationMinutes ? new Date(attempt.startedAt.getTime() + quiz.durationMinutes * 60_000) : null;

    return Ok({
      attemptId: attempt.id,
      quizId,
      title: quiz.title,
      durationMinutes: quiz.durationMinutes,
      questions: this._buildAttemptQuestions(questions, finalQuestionOrder, finalOptionOrders),
      startedAt: attempt.startedAt,
      expiresAt,
      draftAnswers: attempt.draftAnswers ?? {},
    });
  }

  saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>> {
    return this.quizAttemptRepo.saveDraft(attemptId, studentId, answers);
  }

  async submitAttempt(attemptId: number, studentId: number, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>> {
    const attemptResult = await this.quizAttemptRepo.findAttempt(attemptId);
    if (!attemptResult.ok) return attemptResult;
    if (!attemptResult.value) return Err("Pokušaj nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const attempt = attemptResult.value;
    if (attempt.student_id !== studentId) return Err("Nemate dozvolu za ovaj pokušaj", StatusByCode[ErrorCode.FORBIDDEN]);
    if (attempt.submittedAt) return Err("Ovaj pokušaj je već predat", StatusByCode[ErrorCode.VALIDATION]);

    const [quiz, questions] = await Promise.all([
      this._cachedQuiz(attempt.quiz_id),
      this._cachedQuestions(attempt.quiz_id),
    ]);
    if (!quiz) return Err("Kviz nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!questions) return Err("Greška pri učitavanju pitanja", StatusByCode[ErrorCode.INTERNAL]);

    const now = new Date();
    if (quiz.closesAt && now > new Date(quiz.closesAt))
      return Err("attempt.errorQuizClosed", StatusByCode[ErrorCode.FORBIDDEN]);
    if (quiz.durationMinutes) {
      const deadline = new Date(attempt.startedAt.getTime() + quiz.durationMinutes * 60_000);
      if (now > deadline)
        return Err("attempt.errorTimeExpired", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    const penaltyFactor = quiz.penaltyPercent != null ? quiz.penaltyPercent / 100 : 0;
    // Score only the questions drawn for this specific attempt, not the full pool.
    const drawnIds = new Set(attempt.questionOrder as number[]);
    const drawnQuestions = questions.filter(q => drawnIds.has(q.id));
    const { totalScore, maxScore, answers } = scoreSubmission(drawnQuestions, dto, penaltyFactor);

    const submittedAt = new Date();

    // Counter TTL: keep until quiz closes + 24h grace, or 72h if no closesAt.
    const counterTtlSeconds = quiz.closesAt
      ? Math.max(72 * 3600, Math.ceil((new Date(quiz.closesAt).getTime() - Date.now()) / 1000) + 24 * 3600)
      : 72 * 3600;

    try {
      const bufferResult = await bufferSubmission(
        {
          attemptId, studentId,
          quizId:       attempt.quiz_id,
          score:        totalScore,
          maxScore,
          answers,
          scoreColumnId: quiz.scoreColumnId ?? null,
          submittedAt:  submittedAt.toISOString(),
        },
        counterTtlSeconds,
      );

      // "already_pending" = network retry of the same submit — return same score, no error.
      // "already_committed" = flush already wrote to DB — read from DB for accurate result.
      if (bufferResult === "already_committed") {
        return this.getAttemptResult(attemptId, studentId);
      }
      // "ok" or "already_pending": score is in buffer (or already buffered), return immediately.
      return Ok(toAttemptResultDto(attemptId, totalScore, maxScore, submittedAt));
    } catch {
      // Valkey down — synchronous DB fallback so the submission is never lost.
      getAppLogger().warn("[QuizAttemptService.submitAttempt] Valkey unavailable, falling back to sync DB submit");
      const [submitResult, colResult] = await Promise.all([
        this.quizAttemptRepo.submitAttempt(attemptId, studentId, totalScore, maxScore, answers),
        quiz.scoreColumnId ? this.scoreColumnRepo.findColumnById(quiz.scoreColumnId) : Promise.resolve(null),
      ]);
      if (!submitResult.ok) return submitResult;
      if (quiz.scoreColumnId && colResult?.ok && colResult.value?.sheet) {
        const rowResult = await this.scoreRowRepo.findRowByStudentAndSheet(studentId, colResult.value.sheet.id);
        if (rowResult.ok && rowResult.value) {
          await this.scoreCellRepo.upsertCell(rowResult.value.id, quiz.scoreColumnId, String(totalScore));
        }
      }
      return Ok(toAttemptResultDto(attemptId, totalScore, maxScore, submittedAt));
    }
  }

  async getAttemptResult(attemptId: number, studentId: number): Promise<Result<AttemptResultDto>> {
    const [attemptResult, quizAnswersResult] = await Promise.all([
      this.quizAttemptRepo.findAttempt(attemptId),
      this.quizAttemptRepo.findAttemptAnswers(attemptId),
    ]);
    if (!attemptResult.ok) return attemptResult;
    if (!attemptResult.value) return Err("Pokušaj nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const attempt = attemptResult.value;
    if (attempt.student_id !== studentId) return Err("Nemate dozvolu za ovaj pokušaj", StatusByCode[ErrorCode.FORBIDDEN]);
    if (!attempt.submittedAt) return Err("Pokušaj nije završen", StatusByCode[ErrorCode.VALIDATION]);

    const quiz = await this._cachedQuiz(attempt.quiz_id);
    if (!quiz) return Err("Kviz nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const visibilityReached = quiz.showResultsAfter === "submission" || (quiz.showResultsAfter === "closing" && quiz.status === "closed");
    const showAnswers = visibilityReached && quiz.showDetailedResults;
    const detailedAnswers = showAnswers && quizAnswersResult.ok && quizAnswersResult.value.length > 0
      ? quizAnswersResult.value
      : undefined;

    return Ok(toAttemptResultDto(attemptId, attempt.score ?? 0, attempt.maxScore ?? 0, attempt.submittedAt, detailedAnswers));
  }

  async getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>> {
    const [attemptsResult, quiz] = await Promise.all([
      this.quizAttemptRepo.findStudentAttempts(quizId, studentId),
      this._cachedQuiz(quizId),
    ]);
    if (!attemptsResult.ok) return attemptsResult;
    if (!quiz) return Err("Kviz nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const visibilityReached = quiz.showResultsAfter === "submission" || (quiz.showResultsAfter === "closing" && quiz.status === "closed");
    const showAnswers = visibilityReached && quiz.showDetailedResults;
    const submitted = attemptsResult.value.filter(a => a.submittedAt);
    let answersMap = new Map<number, AttemptResultDto["answers"]>();
    if (showAnswers && submitted.length > 0) {
      const batchResult = await this.quizAttemptRepo.findAttemptAnswersBatch(submitted.map(a => a.id));
      if (batchResult.ok) answersMap = batchResult.value;
    }
    return Ok(submitted.map(attempt =>
      toAttemptResultDto(
        attempt.id,
        attempt.score ?? 0,
        attempt.maxScore ?? 0,
        attempt.submittedAt!,
        showAnswers && (answersMap.get(attempt.id)?.length ?? 0) > 0 ? answersMap.get(attempt.id) : undefined,
      ),
    ));
  }

  async getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>> {
    const [attemptResult, answersResult] = await Promise.all([
      this.quizAttemptRepo.findAttempt(attemptId),
      this.quizAttemptRepo.findAttemptAnswers(attemptId),
    ]);
    if (!attemptResult.ok) return attemptResult;
    if (!attemptResult.value) return Err("Pokušaj nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const attempt = attemptResult.value;
    const ownerResult = await this.quizReadRepo.isOwner(attempt.quiz_id, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    if (!attempt.submittedAt) return Err("Pokušaj nije završen", StatusByCode[ErrorCode.VALIDATION]);
    return Ok(toAttemptResultDto(attemptId, attempt.score ?? 0, attempt.maxScore ?? 0, attempt.submittedAt, answersResult.ok ? answersResult.value : undefined));
  }
}
