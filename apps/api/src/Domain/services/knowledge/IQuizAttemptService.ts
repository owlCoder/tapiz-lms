import type { Result } from "../../../shared/result";
import type { QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto } from "../../dto/knowledge/QuizDto";
import type { AttemptFocusEventKind } from "../../dto/knowledge/AttemptFocusEvent";

export interface IQuizAttemptService {
  startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>>;
  saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>>;
  /** Records departures from a lockdown-mode attempt (#41). Advisory: never blocks or auto-submits. */
  recordFocusEvents(attemptId: number, studentId: number, events: Array<{ kind: AttemptFocusEventKind; awayMs?: number | null }>): Promise<Result<void>>;
  submitAttempt(attemptId: number, studentId: number, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>>;
  getAttemptResult(attemptId: number, studentId: number): Promise<Result<AttemptResultDto>>;
  getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>>;
  getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>>;
}
