import type { Result } from "../../../shared/result";
import type { QuizResultsSummaryDto } from "../../dto/knowledge/QuizDto";

export type DiscriminationLabel = "good" | "fair" | "poor";

export interface QuestionStatEntry {
  questionId: number;
  questionText: string;
  totalAnswers: number;
  correctCount: number;
  incorrectCount: number;
  correctPercentage: number;
  difficulty: "easy" | "medium" | "hard";
  /**
   * Upper-lower group discrimination index (−1..1): how much better the top-scoring
   * students did on this question vs the bottom-scoring ones. null when there are too
   * few graded attempts to split into groups. <= ~0.1 flags ambiguous/miskeyed questions.
   */
  discrimination: number | null;
  discriminationLabel: DiscriminationLabel | null;
  /**
   * true when the question is likely flawed:
   * - correctPercentage > 95 (trivially easy / bad question)
   * - discrimination < 0 (negative discrimination — wrong students get it right)
   * - correctPercentage < 5 AND discrimination < 0.1 (too hard and no discrimination power)
   */
  suspectFlag: boolean;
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
