import type { Db } from "../../db/index";
import { QuizAttempt } from "../../../Domain/models/QuizAttempt";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type {
  AttemptQuestionDto,
  StudentAttemptRowDto,
  AttemptAnswerResultDto,
  QuestionAnalyticsDataDto,
  SubmitAnswerDto,
} from "../../../Domain/dto/knowledge/QuizDto";
import type { AttemptFocusEvent } from "../../../Domain/dto/knowledge/AttemptFocusEvent";
import type { Result } from "../../../shared/result";
import type { ILogger } from "../../../Domain/ports/ILogger";

interface IQuizAttemptLifecycleRepository {
  countAttempts(quizId: number, studentId: number): Promise<Result<number>>;
  findActiveAttempt(quizId: number, studentId: number): Promise<Result<QuizAttempt | null>>;
  autoSubmitExpiredAttempt(attemptId: number): Promise<Result<void>>;
  createAttempt(quizId: number, studentId: number, questionOrder: number[], optionOrders: Record<number, number[]>, durationMinutes?: number | null): Promise<Result<QuizAttempt>>;
  findAttempt(attemptId: number): Promise<Result<QuizAttempt | null>>;
  findAttemptQuestions(attemptId: number): Promise<Result<AttemptQuestionDto[]>>;
  saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>>;
  recordFocusEvents(attemptId: number, studentId: number, events: AttemptFocusEvent[], countIncrement: number, maxEvents: number): Promise<Result<void>>;
  submitAttempt(attemptId: number, studentId: number, score: number, maxScore: number, answers: SubmitAnswerDto[]): Promise<Result<void>>;
  findStudentAttempts(quizId: number, studentId: number): Promise<Result<QuizAttempt[]>>;
}

interface IQuizAttemptQueryRepository {
  findAttemptAnswers(attemptId: number): Promise<Result<AttemptAnswerResultDto[]>>;
  findAttemptAnswersBatch(attemptIds: number[]): Promise<Result<Map<number, AttemptAnswerResultDto[]>>>;
  findQuestionAnalyticsData(attemptIds: number[]): Promise<Result<QuestionAnalyticsDataDto[]>>;
  findSubmissions(quizId: number): Promise<Result<StudentAttemptRowDto[]>>;
}

export class QuizAttemptRepository implements IQuizAttemptRepository {
  constructor(
    lifecycle: IQuizAttemptLifecycleRepository,
    query: IQuizAttemptQueryRepository,
    _logger?: ILogger,
    _db?: Db,
  ) {
    this.lifecycle = lifecycle;
    this.query = query;
  }

  private readonly lifecycle: IQuizAttemptLifecycleRepository;
  private readonly query: IQuizAttemptQueryRepository;

  countAttempts(quizId: number, studentId: number): Promise<Result<number>> {
    return this.lifecycle.countAttempts(quizId, studentId);
  }
  findActiveAttempt(quizId: number, studentId: number): Promise<Result<QuizAttempt | null>> {
    return this.lifecycle.findActiveAttempt(quizId, studentId);
  }
  autoSubmitExpiredAttempt(attemptId: number): Promise<Result<void>> {
    return this.lifecycle.autoSubmitExpiredAttempt(attemptId);
  }
  createAttempt(quizId: number, studentId: number, questionOrder: number[], optionOrders: Record<number, number[]>, durationMinutes?: number | null): Promise<Result<QuizAttempt>> {
    return this.lifecycle.createAttempt(quizId, studentId, questionOrder, optionOrders, durationMinutes);
  }
  findAttempt(attemptId: number): Promise<Result<QuizAttempt | null>> {
    return this.lifecycle.findAttempt(attemptId);
  }
  findAttemptQuestions(attemptId: number): Promise<Result<AttemptQuestionDto[]>> {
    return this.lifecycle.findAttemptQuestions(attemptId);
  }
  saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>> {
    return this.lifecycle.saveDraft(attemptId, studentId, answers);
  }
  recordFocusEvents(attemptId: number, studentId: number, events: AttemptFocusEvent[], countIncrement: number, maxEvents: number): Promise<Result<void>> {
    return this.lifecycle.recordFocusEvents(attemptId, studentId, events, countIncrement, maxEvents);
  }
  submitAttempt(attemptId: number, studentId: number, score: number, maxScore: number, answers: SubmitAnswerDto[]): Promise<Result<void>> {
    return this.lifecycle.submitAttempt(attemptId, studentId, score, maxScore, answers);
  }
  findStudentAttempts(quizId: number, studentId: number): Promise<Result<QuizAttempt[]>> {
    return this.lifecycle.findStudentAttempts(quizId, studentId);
  }

  findAttemptAnswers(attemptId: number): Promise<Result<AttemptAnswerResultDto[]>> {
    return this.query.findAttemptAnswers(attemptId);
  }
  findAttemptAnswersBatch(attemptIds: number[]): Promise<Result<Map<number, AttemptAnswerResultDto[]>>> {
    return this.query.findAttemptAnswersBatch(attemptIds);
  }
  findQuestionAnalyticsData(attemptIds: number[]): Promise<Result<QuestionAnalyticsDataDto[]>> {
    return this.query.findQuestionAnalyticsData(attemptIds);
  }
  findSubmissions(quizId: number): Promise<Result<StudentAttemptRowDto[]>> {
    return this.query.findSubmissions(quizId);
  }
}
