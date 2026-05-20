import type { Result } from "../../../shared/result";
import type { Quiz } from "../../models/Quiz";
import type {
  QuizSummaryDto, QuizDetailDto, CreateQuizDto, UpdateQuizDto,
  QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto, QuizResultsSummaryDto,
} from "../../dto/knowledge/QuizDto";

export interface IQuizService {
  getQuizzes(subjectId: number, assistantId?: number): Promise<Result<QuizSummaryDto[]>>;
  getQuizDetail(quizId: number): Promise<Result<QuizDetailDto>>;
  createQuiz(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>>;
  updateQuiz(assistantId: number, quizId: number, dto: UpdateQuizDto): Promise<Result<Quiz>>;
  deleteQuiz(assistantId: number, quizId: number): Promise<Result<void>>;

  startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>>;
  submitAttempt(attemptId: number, studentId: number, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>>;
  getAttemptResult(attemptId: number, studentId: number): Promise<Result<AttemptResultDto>>;
  getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>>;

  getResults(quizId: number, assistantId: number): Promise<Result<QuizResultsSummaryDto>>;
  getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>>;
}
