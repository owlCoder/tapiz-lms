import { Ok, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { QuizResultsSummaryDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { IQuizAnalyticsService, QuestionStatsDto } from "../../../Domain/services/knowledge/IQuizAnalyticsService";
import { buildDistribution, computeDiscrimination } from "./quizScoringHelper";
import { analyzeQuestionQuality, QUESTION_QUALITY_MIN_RESPONSES } from "./questionQualityAnalytics";

export class QuizAnalyticsService implements IQuizAnalyticsService {
  constructor(
    private readonly quizReadRepo: IQuizReadRepository,
    private readonly quizAttemptRepo: IQuizAttemptRepository,
  ) {}

  async getResults(quizId: number, assistantId: number): Promise<Result<QuizResultsSummaryDto>> {
    const ownerResult = await this.quizReadRepo.isOwner(quizId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUIZ_NOT_FOUND_OR_FORBIDDEN);
    const [quizResult, submissionsResult] = await Promise.all([
      this.quizReadRepo.findById(quizId),
      this.quizAttemptRepo.findSubmissions(quizId),
    ]);
    if (!quizResult.ok) return quizResult;
    if (!submissionsResult.ok) return submissionsResult;
    const quiz = quizResult.value!;
    const submissions = submissionsResult.value.filter((submission) => submission.submittedAt !== null);
    const scores = submissions.map((submission) => submission.score ?? 0);
    const avgScore = scores.length > 0
      ? scores.reduce((sum, score) => sum + score, 0) / scores.length
      : null;
    const maxPossible = quiz.questionCount > 0 ? (submissions[0]?.maxScore ?? 0) : 0;
    return Ok({
      quizId,
      title: quiz.title,
      totalSubmissions: submissions.length,
      avgScore,
      maxPossible,
      distribution: buildDistribution(scores, maxPossible),
      submissions,
    });
  }

  async getQuestionStats(quizId: number, assistantId: number): Promise<Result<QuestionStatsDto>> {
    const ownerResult = await this.quizReadRepo.isOwner(quizId, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.QUIZ_NOT_FOUND_OR_FORBIDDEN);

    const submissionsResult = await this.quizAttemptRepo.findSubmissions(quizId);
    if (!submissionsResult.ok) return submissionsResult;
    const submitted = submissionsResult.value.filter((submission) => submission.submittedAt !== null);
    if (submitted.length === 0) {
      return Ok({
        quizId,
        totalAttempts: 0,
        minimumResponses: QUESTION_QUALITY_MIN_RESPONSES,
        questions: [],
      });
    }

    const batchResult = await this.quizAttemptRepo.findQuestionAnalyticsData(
      submitted.map((attempt) => attempt.attemptId),
    );
    if (!batchResult.ok) return batchResult;

    const correctByAttempt = new Map<number, Set<number>>();
    const answeredByAttempt = new Map<number, Set<number>>();
    for (const question of batchResult.value) {
      for (const response of question.responses) {
        const correctSet = correctByAttempt.get(response.attemptId) ?? new Set<number>();
        const answeredSet = answeredByAttempt.get(response.attemptId) ?? new Set<number>();
        if (response.isCorrect) correctSet.add(question.questionId);
        answeredSet.add(question.questionId);
        correctByAttempt.set(response.attemptId, correctSet);
        answeredByAttempt.set(response.attemptId, answeredSet);
      }
    }

    const discriminationByQuestion = computeDiscrimination(
      submitted.map((attempt) => ({
        attemptId: attempt.attemptId,
        score: attempt.maxScore && attempt.maxScore > 0
          ? ((attempt.score ?? 0) / attempt.maxScore) * 100
          : 0,
      })),
      correctByAttempt,
      batchResult.value.map((question) => question.questionId),
      answeredByAttempt,
    );
    const questions = batchResult.value.map((question) => analyzeQuestionQuality(
      question,
      discriminationByQuestion.get(question.questionId) ?? null,
    ));

    return Ok({
      quizId,
      totalAttempts: submitted.length,
      minimumResponses: QUESTION_QUALITY_MIN_RESPONSES,
      questions,
    });
  }
}
