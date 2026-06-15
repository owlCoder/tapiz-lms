import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import type { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import type { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import type { QuizSubmitDto, AttemptResultDto } from "../../../Domain/dto/knowledge/QuizDto";
import { toAttemptResultDto } from "./quizScoringHelper";
import { bufferSubmission } from "../../../Infrastructure/cache/quizSubmitBuffer";
import { getAppLogger } from "../../../Infrastructure/logging/appLogger";
import {
  buildCounterTtlSeconds,
  getAttemptExpiryDate,
  getAttemptOrder,
  scoreAttemptQuestions,
} from "./quizAttemptHelpers";
import type { QuizAttemptStartService } from "./QuizAttemptStartService";

export class QuizAttemptScoreService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly quizAttemptRepo: IQuizAttemptRepository,
    private readonly scoreColumnRepo: IScoreColumnRepository,
    private readonly scoreRowRepo: IScoreRowRepository,
    private readonly scoreCellRepo: IScoreCellRepository,
    private readonly startService: QuizAttemptStartService,
  ) {}

  async submitAttempt(attemptId: number, studentId: number, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>> {
    const attemptResult = await this.quizAttemptRepo.findAttempt(attemptId);
    if (!attemptResult.ok) return attemptResult;
    if (!attemptResult.value) return Err("Pokušaj nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const attempt = attemptResult.value;
    if (attempt.student_id !== studentId) return Err("Nemate dozvolu za ovaj pokušaj", StatusByCode[ErrorCode.FORBIDDEN]);
    if (attempt.submittedAt) return Err("Ovaj pokušaj je već predat", StatusByCode[ErrorCode.VALIDATION]);

    const [quizResult, questions] = await Promise.all([
      this.startService.loadQuiz(attempt.quiz_id),
      this.startService.cachedQuestions(attempt.quiz_id),
    ]);
    if (!quizResult.ok) return quizResult;
    const quiz = quizResult.value;
    if (!questions) return Err("Greška pri učitavanju pitanja", StatusByCode[ErrorCode.INTERNAL]);

    const now = new Date();
    if (quiz.closesAt && now > new Date(quiz.closesAt))
      return Err("attempt.errorQuizClosed", StatusByCode[ErrorCode.FORBIDDEN]);
    if (quiz.durationMinutes) {
      const deadline = getAttemptExpiryDate(attempt.startedAt, quiz.durationMinutes)!;
      if (now > deadline)
        return Err("attempt.errorTimeExpired", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    const { questionOrder } = getAttemptOrder(attempt);
    const { totalScore, maxScore, answers } = scoreAttemptQuestions(quiz, questions, questionOrder, dto);

    const submittedAt = new Date();

    // Counter TTL: keep until quiz closes + 24h grace, or 72h if no closesAt.
    const counterTtlSeconds = buildCounterTtlSeconds(quiz.closesAt ?? null);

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
      getAppLogger().warn("[QuizAttemptScoreService.submitAttempt] Valkey unavailable, falling back to sync DB submit");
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

    const quiz = await this.startService.cachedQuiz(attempt.quiz_id);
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
      this.startService.cachedQuiz(quizId),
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
