import type { Result } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { Quiz } from "../../models/Quiz";
import type {
  QuizSummaryDto, QuizDetailDto, CreateQuizDto, UpdateQuizDto,
  QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto, QuizResultsSummaryDto,
} from "../../dto/knowledge/QuizDto";

export interface QuestionStatEntry {
  questionId: number;
  questionText: string;
  totalAnswers: number;
  correctCount: number;
  incorrectCount: number;
  correctPercentage: number;
  difficulty: "easy" | "medium" | "hard";
}

export interface QuestionStatsDto {
  quizId: number;
  totalAttempts: number;
  questions: QuestionStatEntry[];
}

export interface IQuizService {
  getQuizzes(subjectId: number): Promise<Result<QuizSummaryDto[]>>;
  getQuizzesPaged(subjectId: number, query: PageQuery): Promise<Result<PageResult<QuizSummaryDto>>>;
  getQuizDetail(quizId: number): Promise<Result<QuizDetailDto>>;
  createQuiz(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>>;
  updateQuiz(assistantId: number, quizId: number, dto: UpdateQuizDto): Promise<Result<Quiz>>;
  deleteQuiz(assistantId: number, quizId: number): Promise<Result<void>>;

  startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>>;
  saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>>;
  submitAttempt(attemptId: number, studentId: number, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>>;
  getAttemptResult(attemptId: number, studentId: number): Promise<Result<AttemptResultDto>>;
  getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>>;

  getResults(quizId: number, assistantId: number): Promise<Result<QuizResultsSummaryDto>>;
  getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>>;
  getQuestionStats(quizId: number, assistantId: number): Promise<Result<QuestionStatsDto>>;
}
