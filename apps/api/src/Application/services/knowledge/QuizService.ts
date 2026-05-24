import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { Quiz } from "../../../Domain/models/Quiz";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizWriteRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizWriteRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import type { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import type { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import type {
  QuizSummaryDto, QuizDetailDto, CreateQuizDto, UpdateQuizDto,
  QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto, QuizResultsSummaryDto,
  AttemptAnswerResultDto,
} from "../../../Domain/dto/knowledge/QuizDto";
import type { IQuizService, QuestionStatsDto, QuestionStatEntry } from "../../../Domain/services/knowledge/IQuizService";

export class QuizService implements IQuizService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly quizWriteRepo: IQuizWriteRepository,
    private readonly quizAttemptRepo: IQuizAttemptRepository,
    private readonly questionRepo: IQuestionRepository,
    private readonly scoreColumnRepo: IScoreColumnRepository,
    private readonly scoreRowRepo: IScoreRowRepository,
    private readonly scoreCellRepo: IScoreCellRepository,
  ) {}

  getQuizzes(subjectId: number, assistantId?: number): Promise<Result<QuizSummaryDto[]>> {
    return this.quizReadRepo.findBySubject(subjectId, assistantId);
  }

  async getQuizDetail(quizId: number): Promise<Result<QuizDetailDto>> {
    const result = await this.quizReadRepo.findById(quizId);
    if (!result.ok) return result;
    if (!result.value) return Err("Kviz nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async createQuiz(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>> {
    if (!dto.title?.trim()) return Err("Naziv kviza je obavezan", StatusByCode[ErrorCode.VALIDATION]);
    if (!dto.opensAt) return Err("Datum otvaranja je obavezan", StatusByCode[ErrorCode.VALIDATION]);
    if (!dto.closesAt) return Err("Datum zatvaranja je obavezan", StatusByCode[ErrorCode.VALIDATION]);
    if (!dto.questionIds || dto.questionIds.length === 0) return Err("Kviz mora imati najmanje jedno pitanje", StatusByCode[ErrorCode.VALIDATION]);
    return this.quizWriteRepo.create(assistantId, subjectId, { ...dto, title: dto.title.trim() });
  }

  async updateQuiz(assistantId: number, quizId: number, dto: UpdateQuizDto): Promise<Result<Quiz>> {
    const ownerResult = await this.quizReadRepo.isOwner(quizId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Kviz nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.quizWriteRepo.update(quizId, assistantId, dto);
  }

  async deleteQuiz(assistantId: number, quizId: number): Promise<Result<void>> {
    const result = await this.quizWriteRepo.delete(quizId, assistantId);
    if (!result.ok) return result;
    if (!result.value) return Err("Kviz nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return Ok(undefined);
  }

  async startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>> {
    const quizResult = await this.quizReadRepo.findById(quizId);
    if (!quizResult.ok) return quizResult;
    if (!quizResult.value) return Err("Kviz nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const quiz = quizResult.value;
    if (quiz.status !== "open") return Err("Kviz nije trenutno dostupan", StatusByCode[ErrorCode.FORBIDDEN]);

    await this.quizAttemptRepo.autoSubmitExpiredAttempts(quizId, studentId);

    const countResult = await this.quizAttemptRepo.countAttempts(quizId, studentId);
    if (!countResult.ok) return countResult;
    if (countResult.value >= quiz.maxAttempts) return Err("Iskoristili ste sve pokušaje za ovaj kviz", StatusByCode[ErrorCode.FORBIDDEN]);

    const questionIdsResult = await this.quizReadRepo.getQuizQuestionIds(quizId);
    if (!questionIdsResult.ok) return questionIdsResult;

    const bankResult = await this.questionRepo.findQuestionsByIds(questionIdsResult.value);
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

    return Ok({ attemptId: attempt.id, quizId, title: quiz.title, durationMinutes: quiz.durationMinutes, questions: questionsResult.value, startedAt: attempt.startedAt, expiresAt });
  }

  async submitAttempt(attemptId: number, studentId: number, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>> {
    const attemptResult = await this.quizAttemptRepo.findAttempt(attemptId);
    if (!attemptResult.ok) return attemptResult;
    if (!attemptResult.value) return Err("Pokušaj nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const attempt = attemptResult.value;
    if (attempt.student_id !== studentId) return Err("Nemate dozvolu za ovaj pokušaj", StatusByCode[ErrorCode.FORBIDDEN]);
    if (attempt.submittedAt) return Err("Ovaj pokušaj je već predat", StatusByCode[ErrorCode.VALIDATION]);

    const bankResult = await this.questionRepo.findQuestionsByIds(attempt.questionOrder);
    if (!bankResult.ok) return bankResult;

    const quizResult = await this.quizReadRepo.findById(attempt.quiz_id);
    const quiz = quizResult.ok ? quizResult.value : null;
    const penaltyFactor = quiz?.penaltyPercent ? quiz.penaltyPercent / 100 : 0;

    let totalScore = 0;
    let maxScore = 0;
    const answers: { questionId: number; selectedOptions: number[] }[] = [];

    for (const q of bankResult.value) {
      maxScore += q.points;
      const submitted = dto.answers.find(a => a.questionId === q.id);
      const selected = submitted?.selectedOptions ?? [];
      const correctIds = q.options.filter(o => o.is_correct).map(o => o.id);
      let earned = 0;

      if (q.type === "single" || q.type === "truefalse") {
        if (selected.length === 1 && correctIds.includes(selected[0])) earned = q.points;
        else if (selected.length === 1 && penaltyFactor > 0) earned = -q.points * penaltyFactor;
      } else {
        const selectedSet = new Set(selected);
        if (correctIds.length === selected.length && correctIds.every(id => selectedSet.has(id))) earned = q.points;
        else if (selected.length > 0 && penaltyFactor > 0) earned = -q.points * penaltyFactor;
      }
      totalScore += earned;
      answers.push({ questionId: q.id, selectedOptions: selected });
    }
    totalScore = Math.max(0, totalScore);

    const submitResult = await this.quizAttemptRepo.submitAttempt(attemptId, totalScore, maxScore, answers);
    if (!submitResult.ok) return submitResult;

    if (quiz?.scoreColumnId) {
      const colId = quiz.scoreColumnId;
      const colResult = await this.scoreColumnRepo.findColumnById(colId);
      if (colResult.ok && colResult.value?.sheet) {
        const rowResult = await this.scoreRowRepo.findRowByStudentAndSheet(studentId, colResult.value.sheet.id);
        if (rowResult.ok && rowResult.value) {
          await this.scoreCellRepo.upsertCell(rowResult.value.id, colId, String(totalScore));
        }
      }
    }

    return Ok({ attemptId, score: totalScore, maxScore, percentage: maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0, submittedAt: new Date() });
  }

  async getAttemptResult(attemptId: number, studentId: number): Promise<Result<AttemptResultDto>> {
    const attemptResult = await this.quizAttemptRepo.findAttempt(attemptId);
    if (!attemptResult.ok) return attemptResult;
    if (!attemptResult.value) return Err("Pokušaj nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const attempt = attemptResult.value;
    if (attempt.student_id !== studentId) return Err("Nemate dozvolu za ovaj pokušaj", StatusByCode[ErrorCode.FORBIDDEN]);
    if (!attempt.submittedAt) return Err("Pokušaj nije završen", StatusByCode[ErrorCode.VALIDATION]);

    const quizResult = await this.quizReadRepo.findById(attempt.quiz_id);
    if (!quizResult.ok) return quizResult;
    const quiz = quizResult.value!;
    const showAnswers = quiz.showResultsAfter === "submission" || (quiz.showResultsAfter === "closing" && quiz.status === "closed");
    let detailedAnswers: AttemptAnswerResultDto[] | undefined;
    if (showAnswers) {
      const answersResult = await this.quizAttemptRepo.findAttemptAnswers(attemptId);
      if (answersResult.ok) detailedAnswers = answersResult.value;
    }

    return Ok({ attemptId, score: attempt.score ?? 0, maxScore: attempt.maxScore ?? 0, percentage: (attempt.maxScore ?? 0) > 0 ? Math.round(((attempt.score ?? 0) / attempt.maxScore!) * 100) : 0, submittedAt: attempt.submittedAt, answers: detailedAnswers });
  }

  async getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>> {
    const attemptsResult = await this.quizAttemptRepo.findStudentAttempts(quizId, studentId);
    if (!attemptsResult.ok) return attemptsResult;
    const quizResult = await this.quizReadRepo.findById(quizId);
    if (!quizResult.ok) return quizResult;
    const quiz = quizResult.value!;
    const showAnswers = quiz.showResultsAfter === "submission" || (quiz.showResultsAfter === "closing" && quiz.status === "closed");
    const submitted = attemptsResult.value.filter(a => a.submittedAt);
    let answersMap = new Map<number, AttemptAnswerResultDto[]>();
    if (showAnswers && submitted.length > 0) {
      const batchResult = await this.quizAttemptRepo.findAttemptAnswersBatch(submitted.map(a => a.id));
      if (batchResult.ok) answersMap = batchResult.value;
    }
    return Ok(submitted.map(attempt => ({ attemptId: attempt.id, score: attempt.score ?? 0, maxScore: attempt.maxScore ?? 0, percentage: (attempt.maxScore ?? 0) > 0 ? Math.round(((attempt.score ?? 0) / attempt.maxScore!) * 100) : 0, submittedAt: attempt.submittedAt!, answers: showAnswers ? (answersMap.get(attempt.id) ?? undefined) : undefined })));
  }

  async getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>> {
    const attemptResult = await this.quizAttemptRepo.findAttempt(attemptId);
    if (!attemptResult.ok) return attemptResult;
    if (!attemptResult.value) return Err("Pokušaj nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const attempt = attemptResult.value;
    const ownerResult = await this.quizReadRepo.isOwner(attempt.quiz_id, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    if (!attempt.submittedAt) return Err("Pokušaj nije završen", StatusByCode[ErrorCode.VALIDATION]);
    const answersResult = await this.quizAttemptRepo.findAttemptAnswers(attemptId);
    return Ok({ attemptId, score: attempt.score ?? 0, maxScore: attempt.maxScore ?? 0, percentage: (attempt.maxScore ?? 0) > 0 ? Math.round(((attempt.score ?? 0) / attempt.maxScore!) * 100) : 0, submittedAt: attempt.submittedAt, answers: answersResult.ok ? answersResult.value : undefined });
  }

  async getResults(quizId: number, assistantId: number): Promise<Result<QuizResultsSummaryDto>> {
    const ownerResult = await this.quizReadRepo.isOwner(quizId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Kviz nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    const quizResult = await this.quizReadRepo.findById(quizId);
    if (!quizResult.ok) return quizResult;
    const quiz = quizResult.value!;
    const submissionsResult = await this.quizAttemptRepo.findSubmissions(quizId);
    if (!submissionsResult.ok) return submissionsResult;
    const subs = submissionsResult.value.filter(s => s.submittedAt !== null);
    const scores = subs.map(s => s.score ?? 0);
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
    const maxPossible = quiz.questionCount > 0 ? await this._calcMaxScore(quizId) : 0;
    return Ok({ quizId, title: quiz.title, totalSubmissions: subs.length, avgScore, maxPossible, distribution: buildDistribution(scores, maxPossible), submissions: subs });
  }

  async getQuestionStats(quizId: number, assistantId: number): Promise<Result<QuestionStatsDto>> {
    const ownerResult = await this.quizReadRepo.isOwner(quizId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Kviz nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    const submissionsResult = await this.quizAttemptRepo.findSubmissions(quizId);
    if (!submissionsResult.ok) return submissionsResult;
    const submitted = submissionsResult.value.filter(s => s.submittedAt !== null);
    if (submitted.length === 0) return Ok({ quizId, totalAttempts: 0, questions: [] });

    const batchResult = await this.quizAttemptRepo.findAttemptAnswersBatch(submitted.map(a => a.attemptId));
    if (!batchResult.ok) return batchResult;

    const statsMap = new Map<number, { text: string; total: number; correct: number }>();
    for (const [, answers] of batchResult.value) {
      for (const ans of answers) {
        const entry = statsMap.get(ans.questionId) ?? { text: ans.questionText, total: 0, correct: 0 };
        entry.total++;
        if (ans.isCorrect) entry.correct++;
        statsMap.set(ans.questionId, entry);
      }
    }

    const questions: QuestionStatEntry[] = Array.from(statsMap.entries()).map(([questionId, s]) => {
      const pct = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
      return {
        questionId,
        questionText: s.text,
        totalAnswers: s.total,
        correctCount: s.correct,
        incorrectCount: s.total - s.correct,
        correctPercentage: pct,
        difficulty: pct >= 70 ? "easy" : pct >= 40 ? "medium" : "hard",
      };
    });

    return Ok({ quizId, totalAttempts: submitted.length, questions });
  }

  private async _calcMaxScore(quizId: number): Promise<number> {
    const attemptsResult = await this.quizAttemptRepo.findSubmissions(quizId);
    if (!attemptsResult.ok || attemptsResult.value.length === 0) return 0;
    return attemptsResult.value.find(s => s.maxScore !== null)?.maxScore ?? 0;
  }
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDistribution(scores: number[], maxPossible: number): { range: string; count: number }[] {
  return [
    { label: "0-20%", min: 0, max: 20 },
    { label: "21-40%", min: 21, max: 40 },
    { label: "41-60%", min: 41, max: 60 },
    { label: "61-80%", min: 61, max: 80 },
    { label: "81-100%", min: 81, max: 100 },
  ].map(r => ({
    range: r.label,
    count: scores.filter(s => { const pct = maxPossible > 0 ? (s / maxPossible) * 100 : 0; return pct >= r.min && pct <= r.max; }).length,
  }));
}
