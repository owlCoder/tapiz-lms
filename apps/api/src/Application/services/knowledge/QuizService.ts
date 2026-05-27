import type { Result } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { Quiz } from "../../../Domain/models/Quiz";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizWriteRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizWriteRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import type { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import type { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import type {
  QuizSummaryDto, QuizDetailDto, CreateQuizDto, UpdateQuizDto,
  QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto, QuizResultsSummaryDto,
} from "../../../Domain/dto/knowledge/QuizDto";
import type { IQuizService, QuestionStatsDto } from "../../../Domain/services/knowledge/IQuizService";
import { QuizCrudService } from "./QuizCrudService";
import { QuizAttemptService } from "./QuizAttemptService";
import { QuizAnalyticsService } from "./QuizAnalyticsService";

export class QuizService implements IQuizService {
  private readonly crud: QuizCrudService;
  private readonly attempt: QuizAttemptService;
  private readonly analytics: QuizAnalyticsService;

  constructor(
    quizReadRepo: IQuizReadRepository,
    quizWriteRepo: IQuizWriteRepository,
    quizAttemptRepo: IQuizAttemptRepository,
    questionRepo: IQuestionRepository,
    scoreColumnRepo: IScoreColumnRepository,
    scoreRowRepo: IScoreRowRepository,
    scoreCellRepo: IScoreCellRepository,
  ) {
    this.crud = new QuizCrudService(quizReadRepo, quizWriteRepo);
    this.attempt = new QuizAttemptService(quizReadRepo, quizAttemptRepo, questionRepo, scoreColumnRepo, scoreRowRepo, scoreCellRepo);
    this.analytics = new QuizAnalyticsService(quizReadRepo, quizAttemptRepo);
  }

  getQuizzes(subjectId: number): Promise<Result<QuizSummaryDto[]>> { return this.crud.getQuizzes(subjectId); }
  getQuizzesPaged(subjectId: number, query: PageQuery): Promise<Result<PageResult<QuizSummaryDto>>> { return this.crud.getQuizzesPaged(subjectId, query); }
  getQuizDetail(quizId: number): Promise<Result<QuizDetailDto>> { return this.crud.getQuizDetail(quizId); }
  createQuiz(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>> { return this.crud.createQuiz(assistantId, subjectId, dto); }
  updateQuiz(assistantId: number, quizId: number, dto: UpdateQuizDto): Promise<Result<Quiz>> { return this.crud.updateQuiz(assistantId, quizId, dto); }
  deleteQuiz(assistantId: number, quizId: number): Promise<Result<void>> { return this.crud.deleteQuiz(assistantId, quizId); }

  startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>> { return this.attempt.startAttempt(quizId, studentId); }
  saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>> { return this.attempt.saveDraft(attemptId, studentId, answers); }
  submitAttempt(attemptId: number, studentId: number, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>> { return this.attempt.submitAttempt(attemptId, studentId, dto); }
  getAttemptResult(attemptId: number, studentId: number): Promise<Result<AttemptResultDto>> { return this.attempt.getAttemptResult(attemptId, studentId); }
  getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>> { return this.attempt.getMyAttempts(quizId, studentId); }
  getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>> { return this.attempt.getAttemptResultForAssistant(attemptId, assistantId); }

  getResults(quizId: number, assistantId: number): Promise<Result<QuizResultsSummaryDto>> { return this.analytics.getResults(quizId, assistantId); }
  getQuestionStats(quizId: number, assistantId: number): Promise<Result<QuestionStatsDto>> { return this.analytics.getQuestionStats(quizId, assistantId); }
}
