import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import type { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import type { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import type { QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto, QuizDetailDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { IQuizAttemptService } from "../../../Domain/services/knowledge/IQuizAttemptService";
import { scoreSubmission, toAttemptResultDto, shuffle } from "./quizScoringHelper";
import { getOrSet } from "../../../Infrastructure/cache/cacheHelper";
import { cacheKey } from "../../../shared/cacheKey";

// Quiz detail and questions are identical for every student taking the same quiz.
// Cache them for 60s to absorb burst when 500 students hit start simultaneously.
const QUIZ_CACHE_TTL = 60;
const quizDetailKey = (quizId: number) => cacheKey("quiz", quizId, "detail");
const quizQuestionsKey = (quizId: number) => cacheKey("quiz", quizId, "questions");

export class QuizAttemptService implements IQuizAttemptService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly quizAttemptRepo: IQuizAttemptRepository,
    private readonly scoreColumnRepo: IScoreColumnRepository,
    private readonly scoreRowRepo: IScoreRowRepository,
    private readonly scoreCellRepo: IScoreCellRepository,
  ) {}

  private async _cachedQuiz(quizId: number): Promise<QuizDetailDto | null> {
    return getOrSet(
      quizDetailKey(quizId),
      QUIZ_CACHE_TTL,
      () => this.quizReadRepo.findById(quizId).then(r => { if (!r.ok) throw new Error(r.error); return r.value!; }),
    ).catch(() => null);
  }

  private async _cachedQuestions(quizId: number) {
    return getOrSet(
      quizQuestionsKey(quizId),
      QUIZ_CACHE_TTL,
      () => this.quizReadRepo.findQuizQuestionsWithOptions(quizId).then(r => { if (!r.ok) throw new Error(r.error); return r.value; }),
    ).catch(() => null);
  }

  async startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>> {
    const [cachedQuiz, cachedQuestions, countResult] = await Promise.all([
      this._cachedQuiz(quizId),
      this._cachedQuestions(quizId),
      this.quizAttemptRepo.countAttempts(quizId, studentId),
    ]);

    // Fall back to DB if Valkey missed — rare (cold start or eviction)
    let quiz = cachedQuiz;
    if (!quiz) {
      const r = await this.quizReadRepo.findById(quizId);
      if (!r.ok) return r;
      if (!r.value) return Err("Kviz nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      quiz = r.value;
    }
    if (quiz.status !== "open") return Err("Kviz nije trenutno dostupan", StatusByCode[ErrorCode.FORBIDDEN]);

    if (!countResult.ok) return countResult;
    if (countResult.value >= quiz.maxAttempts) return Err("Iskoristili ste sve pokušaje za ovaj kviz", StatusByCode[ErrorCode.FORBIDDEN]);

    let questions = cachedQuestions;
    if (!questions) {
      const r = await this.quizReadRepo.findQuizQuestionsWithOptions(quizId);
      if (!r.ok) return r;
      questions = r.value;
    }

    // Best-effort fire-and-forget — expiration miss is acceptable, don't block start.
    this.quizAttemptRepo.autoSubmitExpiredAttempts(quizId, studentId).catch(() => {});

    const questionOrder = quiz.shuffleQuestions ? shuffle(questions.map(q => q.id)) : questions.map(q => q.id);
    const optionOrders: Record<number, number[]> = {};
    for (const q of questions) {
      optionOrders[q.id] = quiz.shuffleOptions ? shuffle(q.options.map(o => o.id)) : q.options.map(o => o.id);
    }

    const attemptResult = await this.quizAttemptRepo.createAttempt(quizId, studentId, questionOrder, optionOrders);
    if (!attemptResult.ok) return attemptResult;
    const attempt = attemptResult.value;

    const questionsResult = await this.quizAttemptRepo.findAttemptQuestions(attempt.id);
    if (!questionsResult.ok) return questionsResult;

    const expiresAt = quiz.durationMinutes ? new Date(attempt.startedAt.getTime() + quiz.durationMinutes * 60_000) : null;

    return Ok({ attemptId: attempt.id, quizId, title: quiz.title, durationMinutes: quiz.durationMinutes, questions: questionsResult.value, startedAt: attempt.startedAt, expiresAt, draftAnswers: attempt.draftAnswers ?? {} });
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
      return Err("Rok za predaju kviza je istekao", StatusByCode[ErrorCode.FORBIDDEN]);
    if (quiz.durationMinutes) {
      const deadline = new Date(attempt.startedAt.getTime() + quiz.durationMinutes * 60_000);
      if (now > deadline)
        return Err("Vreme za predaju je isteklo", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    const penaltyFactor = quiz.penaltyPercent != null ? quiz.penaltyPercent / 100 : 0;
    const { totalScore, maxScore, answers } = scoreSubmission(questions, dto, penaltyFactor);

    // Fetch score column in parallel with submit — only used if assistant linked a column.
    const [submitResult, colResult] = await Promise.all([
      this.quizAttemptRepo.submitAttempt(attemptId, totalScore, maxScore, answers),
      quiz.scoreColumnId ? this.scoreColumnRepo.findColumnById(quiz.scoreColumnId) : Promise.resolve(null),
    ]);
    if (!submitResult.ok) return submitResult;

    if (quiz.scoreColumnId && colResult?.ok && colResult.value?.sheet) {
      const rowResult = await this.scoreRowRepo.findRowByStudentAndSheet(studentId, colResult.value.sheet.id);
      if (rowResult.ok && rowResult.value) {
        await this.scoreCellRepo.upsertCell(rowResult.value.id, quiz.scoreColumnId, String(totalScore));
      }
    }

    return Ok(toAttemptResultDto(attemptId, totalScore, maxScore, new Date()));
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
    const showAnswers = quiz.showResultsAfter === "submission" || (quiz.showResultsAfter === "closing" && quiz.status === "closed");
    const detailedAnswers = showAnswers && quizAnswersResult.ok ? quizAnswersResult.value : undefined;

    return Ok(toAttemptResultDto(attemptId, attempt.score ?? 0, attempt.maxScore ?? 0, attempt.submittedAt, detailedAnswers));
  }

  async getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>> {
    const [attemptsResult, quiz] = await Promise.all([
      this.quizAttemptRepo.findStudentAttempts(quizId, studentId),
      this._cachedQuiz(quizId),
    ]);
    if (!attemptsResult.ok) return attemptsResult;
    if (!quiz) return Err("Kviz nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const showAnswers = quiz.showResultsAfter === "submission" || (quiz.showResultsAfter === "closing" && quiz.status === "closed");
    const submitted = attemptsResult.value.filter(a => a.submittedAt);
    let answersMap = new Map<number, AttemptResultDto["answers"]>();
    if (showAnswers && submitted.length > 0) {
      const batchResult = await this.quizAttemptRepo.findAttemptAnswersBatch(submitted.map(a => a.id));
      if (batchResult.ok) answersMap = batchResult.value;
    }
    return Ok(submitted.map(attempt =>
      toAttemptResultDto(attempt.id, attempt.score ?? 0, attempt.maxScore ?? 0, attempt.submittedAt!, showAnswers ? (answersMap.get(attempt.id) ?? undefined) : undefined),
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
