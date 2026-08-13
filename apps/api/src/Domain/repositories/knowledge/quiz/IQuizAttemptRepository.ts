import type { Result } from "../../../../shared/result";
import type { QuizAttempt } from "../../../models/knowledge/QuizAttempt";
import type {
  AttemptQuestionDto,
  StudentAttemptRowDto,
  AttemptAnswerResultDto,
  QuestionAnalyticsDataDto,
  SubmitAnswerDto,
  AttemptStudentScope,
} from "../../../dto/knowledge/QuizDto";
import type { AttemptFocusEvent } from "../../../dto/knowledge/AttemptFocusEvent";

export interface IQuizAttemptRepository {
  countAttempts(quizId: number, studentId: number): Promise<Result<number>>;
  findActiveAttempt(quizId: number, studentId: number): Promise<Result<QuizAttempt | null>>;
  autoSubmitExpiredAttempt(attemptId: number): Promise<Result<void>>;
  createAttempt(quizId: number, studentId: number, questionOrder: number[], optionOrders: Record<number, number[]>, durationMinutes?: number | null): Promise<Result<QuizAttempt>>;
  findAttempt(attemptId: number): Promise<Result<QuizAttempt | null>>;
  findAttemptQuestions(attemptId: number): Promise<Result<AttemptQuestionDto[]>>;
  saveDraft(scope: AttemptStudentScope, answers: Record<number, number[]>): Promise<Result<void>>;
  /**
   * Appends focus-loss events and bumps the counter (#41), keeping only the newest `maxEvents`.
   *
   * `countIncrement` is passed separately from `events.length` because the two answer different
   * questions: the array is the capped sample kept for detail, the increment is how many departures
   * were genuinely reported. Tying the counter to the surviving array would silently undercount
   * exactly when a student left most often — the wrong direction to fail for a number an assistant
   * may read as evidence.
   *
   * Ownership and "not yet submitted" are enforced inside the statement, so a foreign or finished
   * attempt reports `ATTEMPT_NOT_FOUND_OR_SUBMITTED` rather than being recorded against.
   */
  recordFocusEvents(scope: AttemptStudentScope, events: AttemptFocusEvent[], countIncrement: number, maxEvents: number): Promise<Result<void>>;
  submitAttempt(scope: AttemptStudentScope, score: number, maxScore: number, answers: SubmitAnswerDto[]): Promise<Result<void>>;
  findAttemptAnswers(attemptId: number): Promise<Result<AttemptAnswerResultDto[]>>;
  findAttemptAnswersBatch(attemptIds: number[]): Promise<Result<Map<number, AttemptAnswerResultDto[]>>>;
  findQuestionAnalyticsData(attemptIds: number[]): Promise<Result<QuestionAnalyticsDataDto[]>>;
  findSubmissions(quizId: number): Promise<Result<StudentAttemptRowDto[]>>;
  findStudentAttempts(quizId: number, studentId: number): Promise<Result<QuizAttempt[]>>;
}
