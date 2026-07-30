import type { Result } from "../../../../shared/result";
import type { QuizAttempt } from "../../../models/QuizAttempt";
import type {
  AttemptQuestionDto,
  StudentAttemptRowDto,
  AttemptAnswerResultDto,
  SubmitAnswerDto,
} from "../../../dto/knowledge/QuizDto";
import type { AttemptFocusEvent } from "../../../dto/knowledge/AttemptFocusEvent";

export interface IQuizAttemptRepository {
  countAttempts(quizId: number, studentId: number): Promise<Result<number>>;
  findActiveAttempt(quizId: number, studentId: number): Promise<Result<QuizAttempt | null>>;
  autoSubmitExpiredAttempt(attemptId: number): Promise<Result<void>>;
  createAttempt(quizId: number, studentId: number, questionOrder: number[], optionOrders: Record<number, number[]>, durationMinutes?: number | null): Promise<Result<QuizAttempt>>;
  findAttempt(attemptId: number): Promise<Result<QuizAttempt | null>>;
  findAttemptQuestions(attemptId: number): Promise<Result<AttemptQuestionDto[]>>;
  saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>>;
  /**
   * Appends focus-loss events and bumps the counter (#41), keeping only the newest `maxEvents`.
   *
   * Ownership and "not yet submitted" are enforced inside the statement, so a foreign or finished
   * attempt reports `ATTEMPT_NOT_FOUND_OR_SUBMITTED` rather than being recorded against.
   */
  recordFocusEvents(attemptId: number, studentId: number, events: AttemptFocusEvent[], maxEvents: number): Promise<Result<void>>;
  submitAttempt(attemptId: number, studentId: number, score: number, maxScore: number, answers: SubmitAnswerDto[]): Promise<Result<void>>;
  findAttemptAnswers(attemptId: number): Promise<Result<AttemptAnswerResultDto[]>>;
  findAttemptAnswersBatch(attemptIds: number[]): Promise<Result<Map<number, AttemptAnswerResultDto[]>>>;
  findSubmissions(quizId: number): Promise<Result<StudentAttemptRowDto[]>>;
  findStudentAttempts(quizId: number, studentId: number): Promise<Result<QuizAttempt[]>>;
}
