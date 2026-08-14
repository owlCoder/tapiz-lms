import assert from "node:assert/strict";
import test from "node:test";
import type { ExamPaperQuestionSnapshot } from "../src/Domain/dto/exam/ExamDto";
import { examContractManifest } from "../src/Presentation/contracts/exam/examContracts";
import { createExamPaperPackageSchema } from "../src/presentation/schemas/exam/examSchemas";
import {
  buildAssessmentBlueprint,
  buildExamPaperVariants,
  finalizeExamPaperStatus,
} from "../src/Domain/services/exam/examPaperAssembly";

const questions: ExamPaperQuestionSnapshot[] = [
  {
    id: 10,
    sourceQuestionId: 10,
    position: 0,
    text: "Question one",
    type: "single",
    points: 2,
    explanation: null,
    options: [
      { id: 101, text: "A", isCorrect: true, position: 0 },
      { id: 102, text: "B", isCorrect: false, position: 1 },
    ],
    outcome: "O1",
    topic: "T1",
    difficulty: "easy",
  },
  {
    id: 11,
    sourceQuestionId: 11,
    position: 1,
    text: "Question two",
    type: "multiple",
    points: 3,
    explanation: "Explain two",
    options: [
      { id: 111, text: "A", isCorrect: true, position: 0 },
      { id: 112, text: "B", isCorrect: true, position: 1 },
    ],
    outcome: "O1",
    topic: "T2",
    difficulty: "hard",
  },
];

test("exam paper variants are deterministic for the same seed", () => {
  const first = buildExamPaperVariants(questions, 3, "qa-seed");
  const second = buildExamPaperVariants(questions, 3, "qa-seed");
  assert.deepEqual(first, second);
  assert.notDeepEqual(first[0], buildExamPaperVariants(questions, 3, "other-seed")[0]);
});

test("finalized exam papers cannot transition again", () => {
  assert.deepEqual(finalizeExamPaperStatus("draft"), { status: "finalized", versionDelta: 1 });
  assert.equal(finalizeExamPaperStatus("finalized"), null);
});

test("assessment blueprint covers outcome, topic, difficulty and matrix totals", () => {
  const blueprint = buildAssessmentBlueprint(42, 7, questions);
  assert.equal(blueprint.totalQuestions, 2);
  assert.equal(blueprint.totalPoints, 5);
  assert.deepEqual(blueprint.outcomes, [{ key: "O1", questionCount: 2, points: 5, percentage: 100 }]);
  assert.deepEqual(blueprint.difficulties.map((bucket) => bucket.key), ["easy", "hard"]);
  assert.deepEqual(
    blueprint.matrix.map((cell) => [cell.outcome, cell.topic, cell.difficulty, cell.questionCount, cell.points]),
    [["O1", "T1", "easy", 1, 2], ["O1", "T2", "hard", 1, 3]],
  );
});

test("exam paper contracts expose the complete vertical slice", () => {
  const operationIds = examContractManifest.routes.map((route) => route.operationId);
  assert.deepEqual(operationIds.filter((operationId) => operationId.includes("Paper") || operationId.includes("Blueprint")), [
    "examPaperPackageList",
    "examPaperPackageCreate",
    "examPaperPackageGet",
    "examPaperPackageFinalize",
    "assessmentBlueprintGet",
  ]);
});

test("exam paper creation accepts question references instead of client snapshots", () => {
  const result = createExamPaperPackageSchema.safeParse({
    title: "Midterm",
    bankId: 7,
    variantCount: 3,
    questions: [{ questionId: 10 }, { questionId: 11, difficulty: "hard" }],
  });

  assert.equal(result.success, true);
});

test("exam paper creation rejects duplicate question references", () => {
  const result = createExamPaperPackageSchema.safeParse({
    title: "Midterm",
    bankId: 7,
    variantCount: 1,
    questions: [{ questionId: 10 }, { questionId: 10 }],
  });

  assert.equal(result.success, false);
});
