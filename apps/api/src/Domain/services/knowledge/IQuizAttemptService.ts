import type { Result } from "../../../shared/result";
import type { QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto, AttemptStudentScope } from "../../dto/knowledge/QuizDto";
import type { AttemptFocusEventKind } from "../../dto/knowledge/AttemptFocusEvent";

export interface IQuizAttemptService {
  startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>>;
  saveDraft(scope: AttemptStudentScope, answers: Record<number, number[]>): Promise<Result<void>>;
  /** Records departures from a lockdown-mode attempt (#41). Advisory: never blocks or auto-submits. */
  recordFocusEvents(scope: AttemptStudentScope, events: Array<{ kind: AttemptFocusEventKind; awayMs?: number | null }>): Promise<Result<void>>;
  submitAttempt(scope: AttemptStudentScope, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>>;
  getAttemptResult(scope: AttemptStudentScope): Promise<Result<AttemptResultDto>>;
  getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>>;
  getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>>;
}
