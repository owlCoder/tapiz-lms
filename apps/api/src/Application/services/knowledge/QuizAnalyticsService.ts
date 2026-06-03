import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { QuizResultsSummaryDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { IQuizAnalyticsService, QuestionStatsDto, QuestionStatEntry } from "../../../Domain/services/knowledge/IQuizAnalyticsService";
import { buildDistribution, computeDiscrimination } from "./quizScoringHelper";

function discriminationLabel(value: number): "good" | "fair" | "poor" {
  if (value >= 0.3) return "good";
  if (value >= 0.1) return "fair";
  return "poor";
}

export class QuizAnalyticsService implements IQuizAnalyticsService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly quizAttemptRepo: IQuizAttemptRepository,
  ) {}

  async getResults(quizId: number, assistantId: number): Promise<Result<QuizResultsSummaryDto>> {
    const ownerResult = await this.quizReadRepo.isOwner(quizId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Kviz nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    const [quizResult, submissionsResult] = await Promise.all([
      this.quizReadRepo.findById(quizId),
      this.quizAttemptRepo.findSubmissions(quizId),
    ]);
    if (!quizResult.ok) return quizResult;
    if (!submissionsResult.ok) return submissionsResult;
    const quiz = quizResult.value!;
    const subs = submissionsResult.value.filter(s => s.submittedAt !== null);
    const scores = subs.map(s => s.score ?? 0);
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
    const maxPossible = quiz.questionCount > 0 ? (subs[0]?.maxScore ?? 0) : 0;
    return Ok({ quizId, title: quiz.title, totalSubmissions: subs.length, avgScore, maxPossible, distribution: buildDistribution(scores, maxPossible), submissions: subs });
  }

  async getQuestionStats(quizId: number, assistantId: number): Promise<Result<QuestionStatsDto>> {
    const ownerResult = await this.quizReadRepo.isOwner(quizId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Kviz nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    const submissionsResult = await this.quizAttemptRepo.findSubmissions(quizId);
    if (!submissionsResult.ok) return submissionsResult;
    const submitted = submissionsResult.value.filter(s => s.submittedAt !== null);
    if (submitted.length === 0) return Ok({ quizId, totalAttempts: 0, questions: [] });

    const batchResult = await this.quizAttemptRepo.findAttemptAnswersBatch(submitted.map(a => a.attemptId));
    if (!batchResult.ok) return batchResult;

    const statsMap = new Map<number, { text: string; total: number; correct: number }>();
    // Per attempt: the set of question ids answered correctly — feeds the discrimination index.
    const correctByAttempt = new Map<number, Set<number>>();
    for (const [attemptId, answers] of batchResult.value) {
      const correctSet = new Set<number>();
      for (const ans of answers) {
        const entry = statsMap.get(ans.questionId) ?? { text: ans.questionText, total: 0, correct: 0 };
        entry.total++;
        if (ans.isCorrect) {
          entry.correct++;
          correctSet.add(ans.questionId);
        }
        statsMap.set(ans.questionId, entry);
      }
      correctByAttempt.set(attemptId, correctSet);
    }

    const discriminationByQuestion = computeDiscrimination(
      submitted.map(a => ({ attemptId: a.attemptId, score: a.score ?? 0 })),
      correctByAttempt,
      Array.from(statsMap.keys()),
    );

    const questions: QuestionStatEntry[] = Array.from(statsMap.entries()).map(([questionId, s]) => {
      const pct = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
      const discrimination = discriminationByQuestion.has(questionId) ? discriminationByQuestion.get(questionId)! : null;
      const suspectFlag =
        pct > 95 ||
        (discrimination !== null && discrimination < 0) ||
        (pct < 5 && (discrimination === null || discrimination < 0.1));
      return {
        questionId, questionText: s.text, totalAnswers: s.total, correctCount: s.correct,
        incorrectCount: s.total - s.correct, correctPercentage: pct,
        difficulty: pct >= 70 ? "easy" : pct >= 40 ? "medium" : "hard",
        discrimination,
        discriminationLabel: discrimination === null ? null : discriminationLabel(discrimination),
        suspectFlag,
      };
    });

    return Ok({ quizId, totalAttempts: submitted.length, questions });
  }
}
