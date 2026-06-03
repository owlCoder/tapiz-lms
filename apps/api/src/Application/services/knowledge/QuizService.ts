import type { Result } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { Quiz } from "../../../Domain/models/Quiz";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizWriteRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizWriteRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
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
import type { ActivityLogService } from "../activityLog/ActivityLogService";

export class QuizService implements IQuizService {
  private readonly crud: QuizCrudService;
  private readonly attempt: QuizAttemptService;
  private readonly analytics: QuizAnalyticsService;
  private readonly activityLog?: ActivityLogService;

  constructor(
    quizReadRepo: IQuizReadRepository,
    quizWriteRepo: IQuizWriteRepository,
    quizAttemptRepo: IQuizAttemptRepository,
    scoreColumnRepo: IScoreColumnRepository,
    scoreRowRepo: IScoreRowRepository,
    scoreCellRepo: IScoreCellRepository,
    activityLog?: ActivityLogService,
  ) {
    this.crud = new QuizCrudService(quizReadRepo, quizWriteRepo);
    this.attempt = new QuizAttemptService(quizReadRepo, quizAttemptRepo, scoreColumnRepo, scoreRowRepo, scoreCellRepo);
    this.analytics = new QuizAnalyticsService(quizReadRepo, quizAttemptRepo);
    this.activityLog = activityLog;
  }

  getQuizzes(subjectId: number): Promise<Result<QuizSummaryDto[]>> { return this.crud.getQuizzes(subjectId); }
  getQuizzesPaged(subjectId: number, query: PageQuery): Promise<Result<PageResult<QuizSummaryDto>>> { return this.crud.getQuizzesPaged(subjectId, query); }
  getQuizDetail(quizId: number): Promise<Result<QuizDetailDto>> { return this.crud.getQuizDetail(quizId); }

  async createQuiz(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>> {
    const result = await this.crud.createQuiz(assistantId, subjectId, dto);
    if (result.ok) {
      const q = result.value;
      this.activityLog?.log({ assistantId, subjectId: q.subject_id, entity: "quiz", action: "created", entityId: q.id, entityTitle: q.title }).catch(() => {});
    }
    return result;
  }

  async updateQuiz(assistantId: number, quizId: number, dto: UpdateQuizDto): Promise<Result<Quiz>> {
    const result = await this.crud.updateQuiz(assistantId, quizId, dto);
    if (result.ok) {
      const q = result.value;
      const action = dto.opensAt === null ? "unpublished" : dto.opensAt != null ? "published" : "updated";
      this.activityLog?.log({ assistantId, subjectId: q.subject_id, entity: "quiz", action, entityId: q.id, entityTitle: q.title }).catch(() => {});
    }
    return result;
  }

  async deleteQuiz(assistantId: number, quizId: number): Promise<Result<void>> {
    const existing = await this.crud.getQuizDetail(quizId);
    const result = await this.crud.deleteQuiz(assistantId, quizId);
    if (result.ok) {
      const subjectId = existing.ok ? existing.value.subject_id : undefined;
      const entityTitle = existing.ok ? existing.value.title : undefined;
      this.activityLog?.log({ assistantId, subjectId, entity: "quiz", action: "deleted", entityId: quizId, entityTitle }).catch(() => {});
    }
    return result;
  }

  startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>> { return this.attempt.startAttempt(quizId, studentId); }
  saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>> { return this.attempt.saveDraft(attemptId, studentId, answers); }
  submitAttempt(attemptId: number, studentId: number, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>> { return this.attempt.submitAttempt(attemptId, studentId, dto); }
  getAttemptResult(attemptId: number, studentId: number): Promise<Result<AttemptResultDto>> { return this.attempt.getAttemptResult(attemptId, studentId); }
  getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>> { return this.attempt.getMyAttempts(quizId, studentId); }
  getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>> { return this.attempt.getAttemptResultForAssistant(attemptId, assistantId); }

  getResults(quizId: number, assistantId: number): Promise<Result<QuizResultsSummaryDto>> { return this.analytics.getResults(quizId, assistantId); }
  getQuestionStats(quizId: number, assistantId: number): Promise<Result<QuestionStatsDto>> { return this.analytics.getQuestionStats(quizId, assistantId); }
}
