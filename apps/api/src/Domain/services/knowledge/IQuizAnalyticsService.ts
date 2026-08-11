import type { Result } from "../../../shared/result";
import type { QuizResultsSummaryDto } from "../../dto/knowledge/QuizDto";

export type DiscriminationLabel = "good" | "fair" | "poor";
export type AnalysisConfidence = "insufficient" | "limited" | "moderate" | "high";
export type QuestionQualitySignal =
  | "too_easy"
  | "too_hard"
  | "non_functioning_distractor"
  | "low_discrimination"
  | "negative_discrimination";

export interface QuestionOptionStatEntry {
  optionId: number;
  optionText: string;
  isCorrect: boolean;
  selectionCount: number;
  selectionPercentage: number;
  status: "correct_option" | "functioning" | "non_functioning" | "insufficient_data";
}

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
   * students did on this question vs the bottom-scoring ones. null until that question
   * has at least the declared minimum number of responses. A low value is statistical
   * evidence for review, not a semantic diagnosis of the wording.
   */
  discrimination: number | null;
  discriminationLabel: DiscriminationLabel | null;
  /**
   * Backward-compatible alias of `quality.reviewCandidate`. False below the sample threshold.
   */
  suspectFlag: boolean;
  /** Deterministic, sample-aware classification. It never claims semantic wording analysis. */
  quality: {
    status: "insufficient_data" | "healthy" | "review";
    confidence: AnalysisConfidence;
    responseCount: number;
    minimumResponses: number;
    sufficientData: boolean;
    reviewCandidate: boolean;
    signals: QuestionQualitySignal[];
  };
  options: QuestionOptionStatEntry[];
}

export interface QuestionStatsDto {
  quizId: number;
  totalAttempts: number;
  minimumResponses: number;
  questions: QuestionStatEntry[];
}

export interface IQuizAnalyticsService {
  getResults(quizId: number, assistantId: number): Promise<Result<QuizResultsSummaryDto>>;
  getQuestionStats(quizId: number, assistantId: number): Promise<Result<QuestionStatsDto>>;
}
