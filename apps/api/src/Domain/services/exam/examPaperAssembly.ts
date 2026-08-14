import type {
  AssessmentBlueprintBucketDto,
  AssessmentBlueprintDto,
  AssessmentBlueprintMatrixCellDto,
  ExamPaperQuestionSnapshot,
  ExamPaperVariantDto,
  ExamPaperStatus,
} from "../../dto/exam/ExamDto";

export function finalizeExamPaperStatus(status: ExamPaperStatus): { status: "finalized"; versionDelta: 1 } | null {
  return status === "draft" ? { status: "finalized", versionDelta: 1 } : null;
}

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function nextRandom(state: { value: number }): number {
  state.value = Math.imul(state.value ^ (state.value >>> 16), 2246822507);
  state.value = Math.imul(state.value ^ (state.value >>> 13), 3266489909);
  return ((state.value ^ (state.value >>> 16)) >>> 0) / 4294967296;
}

function shuffled<T>(values: T[], state: { value: number }): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(nextRandom(state) * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function buildExamPaperVariants(
  questions: ExamPaperQuestionSnapshot[],
  variantCount: number,
  seed: string,
): Array<Omit<ExamPaperVariantDto, "id">> {
  return Array.from({ length: variantCount }, (_, index) => {
    const variantNumber = index + 1;
    const state = { value: hashSeed(`${seed}:${variantNumber}`) };
    const orderedQuestions = shuffled(questions, state);
    const optionOrders = Object.fromEntries(orderedQuestions.map((question) => [
      String(question.id),
      shuffled(question.options.map((option) => option.id), state),
    ]));

    return {
      variantNumber,
      seed: `${seed}:${variantNumber}`,
      questionIds: orderedQuestions.map((question) => question.id),
      optionOrders,
    };
  });
}

interface BucketAccumulator {
  questionCount: number;
  points: number;
}

function buckets(values: Map<string, BucketAccumulator>, totalQuestions: number): AssessmentBlueprintBucketDto[] {
  return [...values.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => ({
      key,
      questionCount: value.questionCount,
      points: value.points,
      percentage: totalQuestions === 0 ? 0 : Number(((value.questionCount / totalQuestions) * 100).toFixed(2)),
    }));
}

function addBucket(map: Map<string, BucketAccumulator>, key: string, points: number): void {
  const current = map.get(key) ?? { questionCount: 0, points: 0 };
  current.questionCount += 1;
  current.points += points;
  map.set(key, current);
}

export function buildAssessmentBlueprint(
  packageId: number,
  subjectId: number,
  questions: ExamPaperQuestionSnapshot[],
): AssessmentBlueprintDto {
  const outcomes = new Map<string, BucketAccumulator>();
  const topics = new Map<string, BucketAccumulator>();
  const difficulties = new Map<string, BucketAccumulator>();
  const matrix = new Map<string, AssessmentBlueprintMatrixCellDto>();

  for (const question of questions) {
    const outcome = question.outcome ?? "unspecified";
    const topic = question.topic ?? "unspecified";
    addBucket(outcomes, outcome, question.points);
    addBucket(topics, topic, question.points);
    addBucket(difficulties, question.difficulty, question.points);

    const matrixKey = `${outcome}\u0000${topic}\u0000${question.difficulty}`;
    const current = matrix.get(matrixKey) ?? {
      outcome: question.outcome,
      topic: question.topic,
      difficulty: question.difficulty,
      questionCount: 0,
      points: 0,
    };
    current.questionCount += 1;
    current.points += question.points;
    matrix.set(matrixKey, current);
  }

  return {
    packageId,
    subjectId,
    totalQuestions: questions.length,
    totalPoints: questions.reduce((sum, question) => sum + question.points, 0),
    outcomes: buckets(outcomes, questions.length),
    topics: buckets(topics, questions.length),
    difficulties: buckets(difficulties, questions.length),
    matrix: [...matrix.values()].sort((left, right) =>
      `${left.outcome ?? ""}:${left.topic ?? ""}:${left.difficulty}`.localeCompare(
        `${right.outcome ?? ""}:${right.topic ?? ""}:${right.difficulty}`,
      )),
  };
}
