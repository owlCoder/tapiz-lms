import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { Quiz } from "../../../Domain/models/Quiz";
import type { QuestionBank } from "../../../Domain/models/QuestionBank";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizWriteRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizWriteRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { IQuestionBankReadRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IQuestionBankWriteRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankWriteRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import type { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import type { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import type {
  QuizSummaryDto, QuizDetailDto, CreateQuizDto, UpdateQuizDto,
  QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto, QuizResultsSummaryDto,
  AttemptAnswerResultDto,
} from "../../../Domain/dto/knowledge/QuizDto";
import type {
  QuestionBankSummaryDto, QuestionBankDetailDto, QuestionDetailDto, QuestionDrawDto,
  CreateQuestionBankDto, UpdateQuestionBankDto, CreateQuestionDto, UpdateQuestionDto,
} from "../../../Domain/dto/knowledge/QuestionBankDto";
import type { IQuizService } from "../../../Domain/services/facades/IQuizService";

export class QuizBaseService implements IQuizService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly quizWriteRepo: IQuizWriteRepository,
    private readonly quizAttemptRepo: IQuizAttemptRepository,
    private readonly bankReadRepo: IQuestionBankReadRepository,
    private readonly bankWriteRepo: IQuestionBankWriteRepository,
    private readonly questionRepo: IQuestionRepository,
    private readonly scoreColumnRepo: IScoreColumnRepository,
    private readonly scoreRowRepo: IScoreRowRepository,
    private readonly scoreCellRepo: IScoreCellRepository,
  ) {}

  // ── Banks ──────────────────────────────────────────────────────────────────────

  getBanks(subjectId: number): Promise<Result<QuestionBankSummaryDto[]>> {
    return this.bankReadRepo.findBySubject(subjectId);
  }

  async getBankDetail(bankId: number): Promise<Result<QuestionBankDetailDto>> {
    const result = await this.bankReadRepo.findById(bankId);
    if (!result.ok) return result;
    if (!result.value) return Err("Banka pitanja nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async createBank(assistantId: number, subjectId: number, dto: CreateQuestionBankDto): Promise<Result<QuestionBank>> {
    if (!dto.name?.trim()) return Err("Naziv banke je obavezan", StatusByCode[ErrorCode.VALIDATION]);
    return this.bankWriteRepo.create(assistantId, subjectId, { name: dto.name.trim() });
  }

  async updateBank(assistantId: number, bankId: number, dto: UpdateQuestionBankDto): Promise<Result<QuestionBank>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.bankWriteRepo.update(bankId, assistantId, dto);
  }

  async deleteBank(assistantId: number, bankId: number): Promise<Result<void>> {
    const result = await this.bankWriteRepo.delete(bankId, assistantId);
    if (!result.ok) return result;
    if (!result.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return Ok(undefined);
  }

  async drawRandomQuestions(bankId: number, count: number): Promise<Result<QuestionDrawDto[]>> {
    if (count < 1 || count > 100) return Err("Broj pitanja mora biti između 1 i 100", StatusByCode[ErrorCode.VALIDATION]);
    return this.questionRepo.drawRandom(bankId, count);
  }

  // ── Questions ──────────────────────────────────────────────────────────────────

  async addQuestion(assistantId: number, bankId: number, dto: CreateQuestionDto): Promise<Result<QuestionDetailDto>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    if (!dto.text?.trim()) return Err("Tekst pitanja je obavezan", StatusByCode[ErrorCode.VALIDATION]);
    if (!dto.options || dto.options.length < 2) return Err("Pitanje mora imati najmanje 2 opcije", StatusByCode[ErrorCode.VALIDATION]);
    if (!dto.options.some(o => o.is_correct)) return Err("Najmanje jedna opcija mora biti tačna", StatusByCode[ErrorCode.VALIDATION]);

    return this.questionRepo.addQuestion(bankId, dto);
  }

  async updateQuestion(assistantId: number, bankId: number, questionId: number, dto: UpdateQuestionDto): Promise<Result<QuestionDetailDto>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    if (dto.options !== undefined) {
      if (dto.options.length < 2) return Err("Pitanje mora imati najmanje 2 opcije", StatusByCode[ErrorCode.VALIDATION]);
      if (!dto.options.some(o => o.is_correct)) return Err("Najmanje jedna opcija mora biti tačna", StatusByCode[ErrorCode.VALIDATION]);
    }

    return this.questionRepo.updateQuestion(questionId, bankId, dto);
  }

  async deleteQuestion(assistantId: number, bankId: number, questionId: number): Promise<Result<void>> {
    const ownerResult = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Banka pitanja nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    const result = await this.questionRepo.deleteQuestion(questionId, bankId);
    if (!result.ok) return result;
    if (!result.value) return Err("Pitanje nije pronađeno", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(undefined);
  }

  // ── Quizzes ────────────────────────────────────────────────────────────────────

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

  // ── Student: attempts ──────────────────────────────────────────────────────────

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
    const questionOrder = quiz.shuffleQuestions
      ? shuffle(allQuestions.map(q => q.id))
      : allQuestions.map(q => q.id);

    const optionOrders: Record<number, number[]> = {};
    for (const q of allQuestions) {
      optionOrders[q.id] = quiz.shuffleOptions
        ? shuffle(q.options.map(o => o.id))
        : q.options.map(o => o.id);
    }

    const attemptResult = await this.quizAttemptRepo.createAttempt(quizId, studentId, questionOrder, optionOrders);
    if (!attemptResult.ok) return attemptResult;
    const attempt = attemptResult.value;

    const questionsResult = await this.quizAttemptRepo.findAttemptQuestions(attempt.id);
    if (!questionsResult.ok) return questionsResult;

    const expiresAt = quiz.durationMinutes
      ? new Date(attempt.startedAt.getTime() + quiz.durationMinutes * 60_000)
      : null;

    return Ok({
      attemptId:       attempt.id,
      quizId,
      title:           quiz.title,
      durationMinutes: quiz.durationMinutes,
      questions:       questionsResult.value,
      startedAt:       attempt.startedAt,
      expiresAt,
    });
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

    let totalScore = 0;
    let maxScore = 0;
    const answers: { questionId: number; selectedOptions: number[] }[] = [];

    const quizResult = await this.quizReadRepo.findById(attempt.quiz_id);
    const quiz = quizResult.ok ? quizResult.value : null;
    const penaltyFactor = quiz?.penaltyPercent ? quiz.penaltyPercent / 100 : 0;

    for (const q of bankResult.value) {
      maxScore += q.points;
      const submitted = dto.answers.find(a => a.questionId === q.id);
      const selected = submitted?.selectedOptions ?? [];

      const correctIds = q.options.filter(o => o.is_correct).map(o => o.id);
      let earned = 0;

      if (q.type === "single" || q.type === "truefalse") {
        if (selected.length === 1 && correctIds.includes(selected[0])) {
          earned = q.points;
        } else if (selected.length === 1 && penaltyFactor > 0) {
          earned = -q.points * penaltyFactor;
        }
      } else {
        const selectedSet = new Set(selected);
        if (correctIds.length === selected.length && correctIds.every(id => selectedSet.has(id))) {
          earned = q.points;
        } else if (selected.length > 0 && penaltyFactor > 0) {
          earned = -q.points * penaltyFactor;
        }
      }

      totalScore += earned;
      answers.push({ questionId: q.id, selectedOptions: selected });
    }

    totalScore = Math.max(0, totalScore);

    const submitResult = await this.quizAttemptRepo.submitAttempt(attemptId, totalScore, maxScore, answers);
    if (!submitResult.ok) return submitResult;

    // Write score to score sheet column if configured
    if (quiz?.scoreColumnId) {
      const colId = quiz.scoreColumnId;
      const colResult = await this.scoreColumnRepo.findColumnById(colId);
      if (colResult.ok && colResult.value?.sheet) {
        const sheetId = colResult.value.sheet.id;
        const rowResult = await this.scoreRowRepo.findRowByStudentAndSheet(studentId, sheetId);
        if (rowResult.ok && rowResult.value) {
          await this.scoreCellRepo.upsertCell(rowResult.value.id, colId, String(totalScore));
        }
      }
    }

    return Ok({
      attemptId,
      score:       totalScore,
      maxScore,
      percentage:  maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0,
      submittedAt: new Date(),
    });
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

    const showAnswers = quiz.showResultsAfter === "submission" ||
      (quiz.showResultsAfter === "closing" && quiz.status === "closed");

    let detailedAnswers: AttemptAnswerResultDto[] | undefined;
    if (showAnswers) {
      const answersResult = await this.quizAttemptRepo.findAttemptAnswers(attemptId);
      if (answersResult.ok) detailedAnswers = answersResult.value;
    }

    return Ok({
      attemptId,
      score:       attempt.score ?? 0,
      maxScore:    attempt.maxScore ?? 0,
      percentage:  (attempt.maxScore ?? 0) > 0
        ? Math.round(((attempt.score ?? 0) / attempt.maxScore!) * 100)
        : 0,
      submittedAt: attempt.submittedAt,
      answers:     detailedAnswers,
    });
  }

  async getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>> {
    const attemptsResult = await this.quizAttemptRepo.findStudentAttempts(quizId, studentId);
    if (!attemptsResult.ok) return attemptsResult;

    const quizResult = await this.quizReadRepo.findById(quizId);
    if (!quizResult.ok) return quizResult;
    const quiz = quizResult.value!;
    const showAnswers = quiz.showResultsAfter === "submission" ||
      (quiz.showResultsAfter === "closing" && quiz.status === "closed");

    const submitted = attemptsResult.value.filter(a => a.submittedAt);

    let answersMap = new Map<number, AttemptAnswerResultDto[]>();
    if (showAnswers && submitted.length > 0) {
      const batchResult = await this.quizAttemptRepo.findAttemptAnswersBatch(submitted.map(a => a.id));
      if (batchResult.ok) answersMap = batchResult.value;
    }

    return Ok(submitted.map(attempt => ({
      attemptId:   attempt.id,
      score:       attempt.score ?? 0,
      maxScore:    attempt.maxScore ?? 0,
      percentage:  (attempt.maxScore ?? 0) > 0 ? Math.round(((attempt.score ?? 0) / attempt.maxScore!) * 100) : 0,
      submittedAt: attempt.submittedAt!,
      answers:     showAnswers ? (answersMap.get(attempt.id) ?? undefined) : undefined,
    })));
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
    return Ok({
      attemptId,
      score:      attempt.score ?? 0,
      maxScore:   attempt.maxScore ?? 0,
      percentage: (attempt.maxScore ?? 0) > 0 ? Math.round(((attempt.score ?? 0) / attempt.maxScore!) * 100) : 0,
      submittedAt: attempt.submittedAt,
      answers:    answersResult.ok ? answersResult.value : undefined,
    });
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

    const distribution = buildDistribution(scores, maxPossible);

    return Ok({
      quizId,
      title:             quiz.title,
      totalSubmissions:  subs.length,
      avgScore,
      maxPossible,
      distribution,
      submissions:       subs,
    });
  }

  private async _calcMaxScore(quizId: number): Promise<number> {
    const attemptsResult = await this.quizAttemptRepo.findSubmissions(quizId);
    if (!attemptsResult.ok || attemptsResult.value.length === 0) return 0;
    const submitted = attemptsResult.value.find(s => s.maxScore !== null);
    return submitted?.maxScore ?? 0;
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
  const ranges = [
    { label: "0-20%", min: 0, max: 20 },
    { label: "21-40%", min: 21, max: 40 },
    { label: "41-60%", min: 41, max: 60 },
    { label: "61-80%", min: 61, max: 80 },
    { label: "81-100%", min: 81, max: 100 },
  ];

  return ranges.map(r => ({
    range: r.label,
    count: scores.filter(s => {
      const pct = maxPossible > 0 ? (s / maxPossible) * 100 : 0;
      return pct >= r.min && pct <= r.max;
    }).length,
  }));
}
