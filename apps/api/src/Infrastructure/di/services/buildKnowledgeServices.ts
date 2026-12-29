import { QuizService } from "../../../Application/services/knowledge/QuizService";
import { QuizCrudService } from "../../../Application/services/knowledge/QuizCrudService";
import { QuizAttemptService } from "../../../Application/services/knowledge/QuizAttemptService";
import { QuizAnalyticsService } from "../../../Application/services/knowledge/QuizAnalyticsService";
import { QuizAvailabilityService } from "../../../Application/services/knowledge/QuizAvailabilityService";
import { QuestionBankService } from "../../../Application/services/knowledge/QuestionBankService";
import { QuestionTagService } from "../../../Application/services/knowledge/QuestionTagService";
import { PracticalActivityBaseService } from "../../../Application/services/knowledge/PracticalActivityBaseService";
import { SubmissionGradingService } from "../../../Application/services/knowledge/SubmissionGradingService";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { SubjectScopeResolver } from "../../storage/SubjectScopeResolver";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { IActivityLogService } from "../../../Domain/services/activityLog/IActivityLogService";
import type { IQuestionBankService } from "../../../Domain/services/knowledge/IQuestionBankService";
import type { IQuestionTagService } from "../../../Domain/services/knowledge/IQuestionTagService";
import type { IPracticalActivityService } from "../../../Domain/services/knowledge/IPracticalActivityService";
import type { IQuizAvailabilityService } from "../../../Domain/services/knowledge/IQuizAvailabilityService";
import type { IQuizService } from "../../../Domain/services/knowledge/IQuizService";
import type { ISubmissionGradingService } from "../../../Domain/services/knowledge/ISubmissionGradingService";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import type { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import type { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import type { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import type { buildKnowledgeRepositories } from "../repositories/buildKnowledgeRepositories";

import { SubjectAccessGuard } from "../../../Application/services/shared/SubjectAccessGuard";

type KnowledgeRepositories = ReturnType<typeof buildKnowledgeRepositories> & {
  subjectAssistantRepo: ISubjectAssistantBaseRepository;
  columnRepo: IScoreColumnRepository;
  rowRepo: IScoreRowRepository;
  cellRepo: IScoreCellRepository;
  enrollmentChecker: IEnrollmentChecker;
};

interface KnowledgeServices {
  quizService: IQuizService;
  quizAvailabilityService: IQuizAvailabilityService;
  bankService: IQuestionBankService;
  practicalService: IPracticalActivityService;
  submissionService: ISubmissionGradingService;
  questionTagService: IQuestionTagService;
}

export function buildKnowledgeServices(
  r: KnowledgeRepositories,
  logger: ILogger,
  storageService: IFileStorageProvider,
  activityLogService: IActivityLogService,
  scopeResolver: SubjectScopeResolver,
): KnowledgeServices {
  const subjectAccess = new SubjectAccessGuard(r.subjectAssistantRepo, r.enrollmentChecker);
  const bankService = new QuestionBankService(r.questionBankRepo, r.questionBankRepo, r.questionRepo, r.subjectAssistantRepo);
  const quizCrudService = new QuizCrudService(r.quizReadRepo, r.quizWriteRepo, r.questionBankRepo, r.columnRepo, r.questionRepo, subjectAccess);
  // Per-team availability windows (#52): the window repo is passed into the attempt service so
  // quiz start enforces the student's EFFECTIVE window server-side, and reused by the
  // assistant-facing availability service so both read the same resolution rule.
  const quizAttemptService = new QuizAttemptService(r.quizReadRepo, r.quizAttemptRepo, r.columnRepo, r.rowRepo, r.cellRepo, r.questionRepo, r.enrollmentChecker, r.quizTeamWindowRepo);
  const quizAvailabilityService = new QuizAvailabilityService(r.quizReadRepo, r.quizTeamWindowRepo);
  const quizAnalyticsSvc = new QuizAnalyticsService(r.quizReadRepo, r.quizAttemptRepo);
  const quizService = new QuizService(quizCrudService, quizAttemptService, quizAnalyticsSvc, activityLogService);
  const practicalService = new PracticalActivityBaseService(r.practicalRepo, storageService, logger, scopeResolver, subjectAccess, r.columnRepo);
  const submissionService = new SubmissionGradingService(r.practicalRepo, storageService, logger, scopeResolver, subjectAccess);
  const questionTagService = new QuestionTagService(r.questionBankRepo, r.questionTagRepo, r.questionRepo);

  return { quizService, quizAvailabilityService, bankService, practicalService, submissionService, questionTagService };
}
