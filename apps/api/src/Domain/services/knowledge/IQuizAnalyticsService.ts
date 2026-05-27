import type { Result } from "../../../shared/result";
import type { QuizResultsSummaryDto } from "../../dto/knowledge/QuizDto";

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

export interface IQuizAnalyticsService {
  getResults(quizId: number, assistantId: number): Promise<Result<QuizResultsSummaryDto>>;
  getQuestionStats(quizId: number, assistantId: number): Promise<Result<QuestionStatsDto>>;
}
