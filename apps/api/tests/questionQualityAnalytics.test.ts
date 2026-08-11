import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { QuestionAnalyticsDataDto } from "../src/Domain/dto/knowledge/QuizDto";
import {
  analyzeQuestionQuality,
  QUESTION_QUALITY_MIN_RESPONSES,
} from "../src/Application/services/knowledge/questionQualityAnalytics";
import { computeDiscrimination } from "../src/Application/services/knowledge/quizScoringHelper";

function questionWithResponses(
  count: number,
  correctCount: number,
  distractorSelections = 0,
): QuestionAnalyticsDataDto {
  return {
    questionId: 7,
    questionText: "Which answer is correct?",
    questionType: "single",
    options: [
      { optionId: 1, optionText: "Correct", isCorrect: true },
      { optionId: 2, optionText: "Distractor", isCorrect: false },
    ],
    responses: Array.from({ length: count }, (_, index) => ({
      attemptId: index + 1,
      selectedOptions: index < correctCount ? [1] : index < correctCount + distractorSelections ? [2] : [],
      isCorrect: index < correctCount,
    })),
  };
}

describe("question quality analytics", () => {
  it("suppresses quality verdicts below the minimum sample", () => {
    const result = analyzeQuestionQuality(questionWithResponses(19, 19), -1);

    assert.equal(result.quality.status, "insufficient_data");
    assert.equal(result.quality.sufficientData, false);
    assert.equal(result.quality.reviewCandidate, false);
    assert.deepEqual(result.quality.signals, []);
    assert.equal(result.discrimination, null);
    assert.equal(result.options[1]?.status, "insufficient_data");
  });

  it("flags an overly easy item and a non-functioning distractor with adequate data", () => {
    const result = analyzeQuestionQuality(questionWithResponses(QUESTION_QUALITY_MIN_RESPONSES, 19), 0.35);

    assert.equal(result.quality.status, "review");
    assert.deepEqual(result.quality.signals.sort(), ["non_functioning_distractor", "too_easy"]);
    assert.equal(result.options[1]?.selectionPercentage, 0);
    assert.equal(result.options[1]?.status, "non_functioning");
  });

  it("reports negative discrimination as a statistical review candidate", () => {
    const result = analyzeQuestionQuality(questionWithResponses(40, 20, 20), -0.25);

    assert.equal(result.quality.reviewCandidate, true);
    assert.ok(result.quality.signals.includes("negative_discrimination"));
    assert.equal(result.discriminationLabel, "poor");
  });

  it("does not mark a distractor selected by at least five percent as non-functioning", () => {
    const result = analyzeQuestionQuality(questionWithResponses(20, 18, 2), 0.4);

    assert.equal(result.options[1]?.selectionPercentage, 10);
    assert.equal(result.options[1]?.status, "functioning");
    assert.ok(!result.quality.signals.includes("non_functioning_distractor"));
  });
});

describe("discrimination sample threshold", () => {
  it("returns no index below twenty attempts", () => {
    const attempts = Array.from({ length: 19 }, (_, index) => ({ attemptId: index + 1, score: 19 - index }));
    const correct = new Map(attempts.map((attempt) => [attempt.attemptId, new Set([7])]));

    assert.equal(computeDiscrimination(attempts, correct, [7]).size, 0);
  });

  it("computes the upper-lower index from twenty attempts", () => {
    const attempts = Array.from({ length: 20 }, (_, index) => ({ attemptId: index + 1, score: 20 - index }));
    const correct = new Map(attempts.map((attempt, index) => [
      attempt.attemptId,
      index < 5 ? new Set([7]) : new Set<number>(),
    ]));

    assert.equal(computeDiscrimination(attempts, correct, [7]).get(7), 1);
  });

  it("uses the per-question response count for random-draw quizzes", () => {
    const attempts = Array.from({ length: 30 }, (_, index) => ({ attemptId: index + 1, score: 30 - index }));
    const correct = new Map(attempts.map((attempt) => [attempt.attemptId, new Set([7])]));
    const answered = new Map(attempts.slice(0, 19).map((attempt) => [attempt.attemptId, new Set([7])]));

    assert.equal(computeDiscrimination(attempts, correct, [7], answered).size, 0);
  });
});
