import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import type { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import type { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import type { QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { IQuizAttemptService } from "../../../Domain/services/knowledge/IQuizAttemptService";
import { scoreSubmission, toAttemptResultDto, shuffle } from "./quizScoringHelper";

export class QuizAttemptService implements IQuizAttemptService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly quizAttemptRepo: IQuizAttemptRepository,
    private readonly scoreColumnRepo: IScoreColumnRepository,
    private readonly scoreRowRepo: IScoreRowRepository,
    private readonly scoreCellRepo: IScoreCellRepository,
  ) {}

  async startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>> {
    const quizResult = await this.quizReadRepo.findById(quizId);
    if (!quizResult.ok) return quizResult;
    if (!quizResult.value) return Err("Kviz nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const quiz = quizResult.value;
    if (quiz.status !== "open") return Err("Kviz nije trenutno dostupan", StatusByCode[ErrorCode.FORBIDDEN]);

    // Best-effort — failure is non-blocking but expiration won't be processed.
    const expireResult = await this.quizAttemptRepo.autoSubmitExpiredAttempts(quizId, studentId);
    if (!expireResult.ok) return expireResult;

    const [countResult, bankResult] = await Promise.all([
      this.quizAttemptRepo.countAttempts(quizId, studentId),
      this.quizReadRepo.findQuizQuestionsWithOptions(quizId),
    ]);
    if (!countResult.ok) return countResult;
    if (countResult.value >= quiz.maxAttempts) return Err("Iskoristili ste sve pokušaje za ovaj kviz", StatusByCode[ErrorCode.FORBIDDEN]);
    if (!bankResult.ok) return bankResult;
    const allQuestions = bankResult.value;

    const questionOrder = quiz.shuffleQuestions ? shuffle(allQuestions.map(q => q.id)) : allQuestions.map(q => q.id);
    const optionOrders: Record<number, number[]> = {};
    for (const q of allQuestions) {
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

    const [quizResult, cachedQuestionsResult] = await Promise.all([
      this.quizReadRepo.findById(attempt.quiz_id),
      this.quizReadRepo.findQuizQuestionsWithOptions(attempt.quiz_id),
    ]);
    if (!quizResult.ok) return quizResult;
    const quiz = quizResult.value;
    if (!quiz) return Err("Kviz nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const now = new Date();
    if (quiz.closesAt && now > new Date(quiz.closesAt))
      return Err("Rok za predaju kviza je istekao", StatusByCode[ErrorCode.FORBIDDEN]);
    if (quiz.durationMinutes) {
      const deadline = new Date(attempt.startedAt.getTime() + quiz.durationMinutes * 60_000);
      if (now > deadline)
        return Err("Vreme za predaju je isteklo", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    if (!cachedQuestionsResult.ok) return cachedQuestionsResult;

    const penaltyFactor = quiz.penaltyPercent != null ? quiz.penaltyPercent / 100 : 0;

    const { totalScore, maxScore, answers } = scoreSubmission(cachedQuestionsResult.value, dto, penaltyFactor);

    const submitResult = await this.quizAttemptRepo.submitAttempt(attemptId, totalScore, maxScore, answers);
    if (!submitResult.ok) return submitResult;

    if (quiz.scoreColumnId) {
      const colId = quiz.scoreColumnId;
      const colResult = await this.scoreColumnRepo.findColumnById(colId);
      if (colResult.ok && colResult.value?.sheet) {
        const rowResult = await this.scoreRowRepo.findRowByStudentAndSheet(studentId, colResult.value.sheet.id);
        if (rowResult.ok && rowResult.value) {
          await this.scoreCellRepo.upsertCell(rowResult.value.id, colId, String(totalScore));
        }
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

    const quizResult = await this.quizReadRepo.findById(attempt.quiz_id);
    if (!quizResult.ok) return quizResult;
    const quiz = quizResult.value!;
    const showAnswers = quiz.showResultsAfter === "submission" || (quiz.showResultsAfter === "closing" && quiz.status === "closed");
    const detailedAnswers = showAnswers && quizAnswersResult.ok ? quizAnswersResult.value : undefined;

    return Ok(toAttemptResultDto(attemptId, attempt.score ?? 0, attempt.maxScore ?? 0, attempt.submittedAt, detailedAnswers));
  }

  async getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>> {
    const attemptsResult = await this.quizAttemptRepo.findStudentAttempts(quizId, studentId);
    if (!attemptsResult.ok) return attemptsResult;
    const quizResult = await this.quizReadRepo.findById(quizId);
    if (!quizResult.ok) return quizResult;
    const quiz = quizResult.value!;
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
