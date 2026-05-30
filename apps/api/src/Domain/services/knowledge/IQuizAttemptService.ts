import type { Result } from "../../../shared/result";
import type { QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto } from "../../dto/knowledge/QuizDto";

export interface IQuizAttemptService {
  startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>>;
  saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>>;
  submitAttempt(attemptId: number, studentId: number, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>>;
  getAttemptResult(attemptId: number, studentId: number): Promise<Result<AttemptResultDto>>;
  getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>>;
  getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>>;
}
