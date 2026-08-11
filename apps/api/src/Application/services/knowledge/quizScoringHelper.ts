import type { AttemptResultDto, QuizSubmitDto, SubmitAnswerDto } from "../../../Domain/dto/knowledge/QuizDto";

interface QuestionWithOptions {
  id: number;
  type: string;
  points: number;
  options: { id: number; is_correct: boolean }[];
}

export function scoreSubmission(
  questions: QuestionWithOptions[],
  dto: QuizSubmitDto,
  penaltyFactor: number,
): { totalScore: number; maxScore: number; answers: SubmitAnswerDto[] } {
  let totalScore = 0;
  let maxScore = 0;
  const answers: SubmitAnswerDto[] = [];

  for (const q of questions) {
    maxScore += q.points;
    const submitted = dto.answers.find(a => a.questionId === q.id);
    const selected = submitted?.selectedOptions ?? [];
    const correctIds = q.options.filter(o => o.is_correct).map(o => o.id);
    let earned = 0;

    if (q.type === "single" || q.type === "truefalse") {
      if (selected.length === 1 && correctIds.includes(selected[0])) earned = q.points;
      else if (selected.length === 1 && penaltyFactor > 0) earned = -q.points * penaltyFactor;
    } else {
      const selectedSet = new Set(selected);
      if (correctIds.length === selected.length && correctIds.every(id => selectedSet.has(id))) earned = q.points;
      else if (selected.length > 0 && penaltyFactor > 0) earned = -q.points * penaltyFactor;
    }
    totalScore += earned;
    answers.push({ questionId: q.id, selectedOptions: selected });
  }

  return { totalScore: Math.max(0, totalScore), maxScore, answers };
}

export function toAttemptResultDto(
  attemptId: number,
  score: number,
  maxScore: number,
  submittedAt: Date,
  answers?: AttemptResultDto["answers"],
): AttemptResultDto {
  return {
    attemptId,
    score,
    maxScore,
    percentage: maxScore > 0 ? Math.round((score / maxScore) * 100) : 0,
    submittedAt,
    answers,
  };
}

export function buildDistribution(scores: number[], maxPossible: number): { range: string; count: number }[] {
  return [
    { label: "0-20%", min: 0, max: 20 },
    { label: "21-40%", min: 21, max: 40 },
    { label: "41-60%", min: 41, max: 60 },
    { label: "61-80%", min: 61, max: 80 },
    { label: "81-100%", min: 81, max: 100 },
  ].map(r => ({
    range: r.label,
    count: scores.filter(s => {
      const pct = maxPossible > 0 ? (s / maxPossible) * 100 : 0;
      return pct >= r.min && pct <= r.max;
    }).length,
  }));
}

/**
 * Upper-lower group discrimination index per question.
 * Ranks attempts by total score, compares the top group vs the bottom group
 * (27% each — the classic psychometric split), and for each question returns
 * (proportion correct in top) − (proportion correct in bottom), in −1..1.
 * Returns an empty map when there are too few attempts to form groups.
 */
export function computeDiscrimination(
  attempts: { attemptId: number; score: number }[],
  correctByAttempt: Map<number, Set<number>>,
  questionIds: number[],
  answeredByAttempt?: Map<number, Set<number>>,
): Map<number, number> {
  const result = new Map<number, number>();
  const ranked = [...attempts].sort((a, b) => b.score - a.score);
  const proportionCorrect = (group: { attemptId: number }[], questionId: number): number => {
    const correct = group.reduce(
      (acc, a) => acc + (correctByAttempt.get(a.attemptId)?.has(questionId) ? 1 : 0),
      0,
    );
    return group.length > 0 ? correct / group.length : 0;
  };

  for (const questionId of questionIds) {
    const eligible = answeredByAttempt
      ? ranked.filter((attempt) => answeredByAttempt.get(attempt.attemptId)?.has(questionId))
      : ranked;
    // Threshold is per item: random-draw quizzes can have many attempts but few responses to one item.
    if (eligible.length < 20) continue;
    const groupSize = Math.max(1, Math.round(eligible.length * 0.27));
    const top = eligible.slice(0, groupSize);
    const bottom = eligible.slice(eligible.length - groupSize);
    const d = proportionCorrect(top, questionId) - proportionCorrect(bottom, questionId);
    result.set(questionId, Math.round(d * 100) / 100);
  }
  return result;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
