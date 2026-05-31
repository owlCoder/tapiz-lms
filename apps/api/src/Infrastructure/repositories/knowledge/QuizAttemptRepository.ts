import type { Db } from "../../db/index";
import { QuizAttempt } from "../../../Domain/models/QuizAttempt";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type {
  AttemptQuestionDto,
  StudentAttemptRowDto,
  AttemptAnswerResultDto,
  SubmitAnswerDto,
} from "../../../Domain/dto/knowledge/QuizDto";
import type { Result } from "../../../shared/result";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { QuizAttemptLifecycleRepository } from "./QuizAttemptLifecycleRepository";
import { QuizAttemptQueryRepository } from "./QuizAttemptQueryRepository";

export class QuizAttemptRepository implements IQuizAttemptRepository {
  private readonly lifecycle: QuizAttemptLifecycleRepository;
  private readonly query: QuizAttemptQueryRepository;

  constructor(db: Db, logger: ILogger) {
    this.lifecycle = new QuizAttemptLifecycleRepository(db, logger);
    this.query     = new QuizAttemptQueryRepository(db, logger);
  }

  countAttempts(quizId: number, studentId: number): Promise<Result<number>> {
    return this.lifecycle.countAttempts(quizId, studentId);
  }
  findActiveAttempt(quizId: number, studentId: number): Promise<Result<QuizAttempt | null>> {
    return this.lifecycle.findActiveAttempt(quizId, studentId);
  }
  autoSubmitExpiredAttempts(quizId: number, studentId: number): Promise<Result<void>> {
    return this.lifecycle.autoSubmitExpiredAttempts(quizId, studentId);
  }
  createAttempt(quizId: number, studentId: number, questionOrder: number[], optionOrders: Record<number, number[]>): Promise<Result<QuizAttempt>> {
    return this.lifecycle.createAttempt(quizId, studentId, questionOrder, optionOrders);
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
  findSubmissions(quizId: number): Promise<Result<StudentAttemptRowDto[]>> {
    return this.query.findSubmissions(quizId);
  }
}
