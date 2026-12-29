import type { Result } from "../../../shared/result";
import type { AttemptFocusEventKind } from "../../../Domain/dto/knowledge/AttemptFocusEvent";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { Quiz } from "../../../Domain/models/knowledge/Quiz";
import type {
  QuizSummaryDto, QuizDetailDto, CreateQuizDto, UpdateQuizDto,
  QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto, QuizResultsSummaryDto, AttemptStudentScope,
} from "../../../Domain/dto/knowledge/QuizDto";
import type { IQuizService, QuestionStatsDto } from "../../../Domain/services/knowledge/IQuizService";
import type { IQuizCrudService } from "../../../Domain/services/knowledge/IQuizCrudService";
import type { IQuizAttemptService } from "../../../Domain/services/knowledge/IQuizAttemptService";
import type { IQuizAnalyticsService } from "../../../Domain/services/knowledge/IQuizAnalyticsService";
import type { SubjectCaller } from "../shared/SubjectAccessGuard";
import type { IActivityLogService } from "../../../Domain/services/activityLog/IActivityLogService";
import { runInBackground } from "../../../Infrastructure/background/backgroundTask";

export class QuizService implements IQuizService {
  constructor(
    private readonly crud: IQuizCrudService,
    private readonly attempt: IQuizAttemptService,
    private readonly analytics: IQuizAnalyticsService,
    private readonly activityLog?: IActivityLogService,
  ) {}

  getQuizzes(subjectId: number, caller: SubjectCaller): Promise<Result<QuizSummaryDto[]>> { return this.crud.getQuizzes(subjectId, caller); }
  getQuizzesPaged(subjectId: number, query: PageQuery, caller: SubjectCaller): Promise<Result<PageResult<QuizSummaryDto>>> { return this.crud.getQuizzesPaged(subjectId, query, caller); }
  getQuizDetail(quizId: number, caller: SubjectCaller): Promise<Result<QuizDetailDto>> { return this.crud.getQuizDetail(quizId, caller); }

  async createQuiz(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>> {
    const result = await this.crud.createQuiz(assistantId, subjectId, dto);
    if (result.ok) {
      const q = result.value;
      const logged = this.activityLog?.log({ assistantId, subjectId: q.subject_id, entity: "quiz", action: "created", entityId: q.id, entityTitle: q.title });
      if (logged) runInBackground("quiz-activity-log-created", logged);
    }
    return result;
  }

  async updateQuiz(assistantId: number, quizId: number, dto: UpdateQuizDto): Promise<Result<Quiz>> {
    const result = await this.crud.updateQuiz(assistantId, quizId, dto);
    if (result.ok) {
      const q = result.value;
      const action = dto.opensAt === null ? "unpublished" : dto.opensAt != null ? "published" : "updated";
      const logged = this.activityLog?.log({ assistantId, subjectId: q.subject_id, entity: "quiz", action, entityId: q.id, entityTitle: q.title });
      if (logged) runInBackground("quiz-activity-log-updated", logged);
    }
    return result;
  }

  async deleteQuiz(assistantId: number, quizId: number): Promise<Result<void>> {
    const existing = await this.crud.getQuizDetail(quizId, { id: assistantId, role: "assistant" });
    const result = await this.crud.deleteQuiz(assistantId, quizId);
    if (result.ok) {
      const subjectId = existing.ok ? existing.value.subject_id : undefined;
      const entityTitle = existing.ok ? existing.value.title : undefined;
      const logged = this.activityLog?.log({ assistantId, subjectId, entity: "quiz", action: "deleted", entityId: quizId, entityTitle });
      if (logged) runInBackground("quiz-activity-log-deleted", logged);
    }
    return result;
  }

  startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>> { return this.attempt.startAttempt(quizId, studentId); }
  saveDraft(scope: AttemptStudentScope, answers: Record<number, number[]>): Promise<Result<void>> { return this.attempt.saveDraft(scope, answers); }
  recordFocusEvents(scope: AttemptStudentScope, events: Array<{ kind: AttemptFocusEventKind; awayMs?: number | null }>): Promise<Result<void>> { return this.attempt.recordFocusEvents(scope, events); }
  submitAttempt(scope: AttemptStudentScope, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>> { return this.attempt.submitAttempt(scope, dto); }
  getAttemptResult(scope: AttemptStudentScope): Promise<Result<AttemptResultDto>> { return this.attempt.getAttemptResult(scope); }
  getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>> { return this.attempt.getMyAttempts(quizId, studentId); }
  getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>> { return this.attempt.getAttemptResultForAssistant(attemptId, assistantId); }

  getResults(quizId: number, assistantId: number): Promise<Result<QuizResultsSummaryDto>> { return this.analytics.getResults(quizId, assistantId); }
  getQuestionStats(quizId: number, assistantId: number): Promise<Result<QuestionStatsDto>> { return this.analytics.getQuestionStats(quizId, assistantId); }
}
