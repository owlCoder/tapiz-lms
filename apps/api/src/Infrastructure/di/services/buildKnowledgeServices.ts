import { QuizService } from "../../../Application/services/knowledge/QuizService";
import { QuizCrudService } from "../../../Application/services/knowledge/QuizCrudService";
import { QuizAttemptService } from "../../../Application/services/knowledge/QuizAttemptService";
import { QuizAnalyticsService } from "../../../Application/services/knowledge/QuizAnalyticsService";
import { QuizAvailabilityService } from "../../../Application/services/knowledge/QuizAvailabilityService";
import { QuestionBankService } from "../../../Application/services/knowledge/QuestionBankService";
import { QuestionTagService } from "../../../Application/services/knowledge/QuestionTagService";
import { PracticalActivityBaseService } from "../../../Application/services/knowledge/PracticalActivityBaseService";
import { SubmissionGradingService } from "../../../Application/services/knowledge/SubmissionGradingService";
import { HttpFileStorageService } from "../../storage/HttpFileStorageService";
import type { SubjectScopeResolver } from "../../storage/SubjectScopeResolver";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildKnowledgeServices(
  r: AppRepositories,
  logger: ILogger,
  storageService: HttpFileStorageService,
  activityLogService: AppServices["activityLogService"],
  scopeResolver: SubjectScopeResolver,
): Pick<
  AppServices,
  "quizService" | "quizAvailabilityService" | "bankService" | "practicalService" | "submissionService" | "questionTagService"
> {
  const bankService = new QuestionBankService(r.questionBankRepo, r.questionBankRepo, r.questionRepo, r.subjectAssistantRepo);
  const quizCrudService = new QuizCrudService(r.quizReadRepo, r.quizWriteRepo, r.questionBankRepo);
  // Per-team availability windows (#52): the window repo is passed into the attempt service so
  // quiz start enforces the student's EFFECTIVE window server-side, and reused by the
  // assistant-facing availability service so both read the same resolution rule.
  const quizAttemptService = new QuizAttemptService(r.quizReadRepo, r.quizAttemptRepo, r.columnRepo, r.rowRepo, r.cellRepo, r.questionRepo, r.enrollmentChecker, r.quizTeamWindowRepo);
  const quizAvailabilityService = new QuizAvailabilityService(r.quizReadRepo, r.quizTeamWindowRepo);
  const quizAnalyticsSvc = new QuizAnalyticsService(r.quizReadRepo, r.quizAttemptRepo);
  const quizService = new QuizService(quizCrudService, quizAttemptService, quizAnalyticsSvc, activityLogService);
  const practicalService = new PracticalActivityBaseService(r.practicalRepo, storageService, logger, scopeResolver);
  const submissionService = new SubmissionGradingService(r.practicalRepo, storageService, logger, scopeResolver);
  const questionTagService = new QuestionTagService(r.questionBankRepo, r.questionTagRepo, r.questionRepo);

  return { quizService, quizAvailabilityService, bankService, practicalService, submissionService, questionTagService };
}
