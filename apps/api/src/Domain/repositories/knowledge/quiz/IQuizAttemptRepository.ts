import type { Result } from "../../../../shared/result";
import type { QuizAttempt } from "../../../models/QuizAttempt";
import type {
  AttemptQuestionDto,
  StudentAttemptRowDto,
  AttemptAnswerResultDto,
  SubmitAnswerDto,
} from "../../../dto/knowledge/QuizDto";

export interface IQuizAttemptRepository {
  countAttempts(quizId: number, studentId: number): Promise<Result<number>>;
  findActiveAttempt(quizId: number, studentId: number): Promise<Result<QuizAttempt | null>>;
  autoSubmitExpiredAttempts(quizId: number, studentId: number): Promise<Result<void>>;
  createAttempt(quizId: number, studentId: number, questionOrder: number[], optionOrders: Record<number, number[]>, durationMinutes?: number | null): Promise<Result<QuizAttempt>>;
  findAttempt(attemptId: number): Promise<Result<QuizAttempt | null>>;
  findAttemptQuestions(attemptId: number): Promise<Result<AttemptQuestionDto[]>>;
  saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>>;
  submitAttempt(attemptId: number, studentId: number, score: number, maxScore: number, answers: SubmitAnswerDto[]): Promise<Result<void>>;
  findAttemptAnswers(attemptId: number): Promise<Result<AttemptAnswerResultDto[]>>;
  findAttemptAnswersBatch(attemptIds: number[]): Promise<Result<Map<number, AttemptAnswerResultDto[]>>>;
  findSubmissions(quizId: number): Promise<Result<StudentAttemptRowDto[]>>;
  findStudentAttempts(quizId: number, studentId: number): Promise<Result<QuizAttempt[]>>;
}
