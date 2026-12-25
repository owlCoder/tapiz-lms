import type { QuestionAnalyticsDataDto } from "../../../Domain/dto/knowledge/QuizDto";
import type {
  AnalysisConfidence,
  QuestionQualitySignal,
  QuestionStatEntry,
} from "../../../Domain/services/knowledge/IQuizAnalyticsService";

export const QUESTION_QUALITY_MIN_RESPONSES = 20;
export const NON_FUNCTIONING_DISTRACTOR_PERCENT = 5;

function confidenceFor(responseCount: number): AnalysisConfidence {
  if (responseCount < QUESTION_QUALITY_MIN_RESPONSES) return "insufficient";
  if (responseCount < 50) return "limited";
  if (responseCount < 100) return "moderate";
  return "high";
}

function discriminationLabel(value: number): "good" | "fair" | "poor" {
  if (value >= 0.3) return "good";
  if (value >= 0.1) return "fair";
  return "poor";
}

export function analyzeQuestionQuality(
  question: QuestionAnalyticsDataDto,
  discrimination: number | null,
): QuestionStatEntry {
  const responseCount = question.responses.length;
  const correctCount = question.responses.filter((response) => response.isCorrect).length;
  const correctPercentage = responseCount > 0 ? Math.round((correctCount / responseCount) * 100) : 0;
  const sufficientData = responseCount >= QUESTION_QUALITY_MIN_RESPONSES;
  const confidence = confidenceFor(responseCount);
  const signals: QuestionQualitySignal[] = [];

  if (sufficientData && correctPercentage >= 90) signals.push("too_easy");
  if (sufficientData && correctPercentage <= 20) signals.push("too_hard");
  if (sufficientData && discrimination !== null && discrimination < 0) {
    signals.push("negative_discrimination");
  } else if (sufficientData && discrimination !== null && discrimination < 0.1) {
    signals.push("low_discrimination");
  }

  const options = question.options.map((option) => {
    const selectionCount = question.responses.filter((response) =>
      response.selectedOptions.includes(option.optionId)
    ).length;
    const selectionPercentage = responseCount > 0
      ? Math.round((selectionCount / responseCount) * 1000) / 10
      : 0;
    const status = option.isCorrect
      ? "correct_option" as const
      : !sufficientData
        ? "insufficient_data" as const
        : selectionPercentage < NON_FUNCTIONING_DISTRACTOR_PERCENT
          ? "non_functioning" as const
          : "functioning" as const;
    return {
      optionId: option.optionId,
      optionText: option.optionText,
      isCorrect: option.isCorrect,
      selectionCount,
      selectionPercentage,
      status,
    };
  });
  if (options.some((option) => option.status === "non_functioning")) {
    signals.push("non_functioning_distractor");
  }

  const reviewCandidate = sufficientData && signals.length > 0;
  return {
    questionId: question.questionId,
    questionText: question.questionText,
    totalAnswers: responseCount,
    correctCount,
    incorrectCount: responseCount - correctCount,
    correctPercentage,
    difficulty: correctPercentage >= 70 ? "easy" : correctPercentage >= 40 ? "medium" : "hard",
    discrimination: sufficientData ? discrimination : null,
    discriminationLabel: sufficientData && discrimination !== null
      ? discriminationLabel(discrimination)
      : null,
    suspectFlag: reviewCandidate,
    quality: {
      status: !sufficientData ? "insufficient_data" : reviewCandidate ? "review" : "healthy",
      confidence,
      responseCount,
      minimumResponses: QUESTION_QUALITY_MIN_RESPONSES,
      sufficientData,
      reviewCandidate,
      signals,
    },
    options,
  };
}
