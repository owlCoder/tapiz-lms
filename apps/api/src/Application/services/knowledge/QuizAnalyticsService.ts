import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { QuizResultsSummaryDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { IQuizAnalyticsService, QuestionStatsDto, QuestionStatEntry } from "../../../Domain/services/knowledge/IQuizAnalyticsService";
import { buildDistribution } from "./quizScoringHelper";

export class QuizAnalyticsService implements IQuizAnalyticsService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly quizAttemptRepo: IQuizAttemptRepository,
  ) {}

  async getResults(quizId: number, assistantId: number): Promise<Result<QuizResultsSummaryDto>> {
    const ownerResult = await this.quizReadRepo.isOwner(quizId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Kviz nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    const quizResult = await this.quizReadRepo.findById(quizId);
    if (!quizResult.ok) return quizResult;
    const quiz = quizResult.value!;
    const submissionsResult = await this.quizAttemptRepo.findSubmissions(quizId);
    if (!submissionsResult.ok) return submissionsResult;
    const subs = submissionsResult.value.filter(s => s.submittedAt !== null);
    const scores = subs.map(s => s.score ?? 0);
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
    const maxPossible = quiz.questionCount > 0 ? await this._calcMaxScore(quizId) : 0;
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
    for (const [, answers] of batchResult.value) {
      for (const ans of answers) {
        const entry = statsMap.get(ans.questionId) ?? { text: ans.questionText, total: 0, correct: 0 };
        entry.total++;
        if (ans.isCorrect) entry.correct++;
        statsMap.set(ans.questionId, entry);
      }
    }

    const questions: QuestionStatEntry[] = Array.from(statsMap.entries()).map(([questionId, s]) => {
      const pct = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
      return { questionId, questionText: s.text, totalAnswers: s.total, correctCount: s.correct, incorrectCount: s.total - s.correct, correctPercentage: pct, difficulty: pct >= 70 ? "easy" : pct >= 40 ? "medium" : "hard" };
    });

    return Ok({ quizId, totalAttempts: submitted.length, questions });
  }

  private async _calcMaxScore(quizId: number): Promise<number> {
    const attemptsResult = await this.quizAttemptRepo.findSubmissions(quizId);
    if (!attemptsResult.ok || attemptsResult.value.length === 0) return 0;
    return attemptsResult.value.find(s => s.maxScore !== null)?.maxScore ?? 0;
  }
}
