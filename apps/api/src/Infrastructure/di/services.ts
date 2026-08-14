import type { AppRepositories } from "./repositories";
import type { Db } from "../db/index";
import { HttpEmailService }              from "../email/HttpEmailService";
import { HttpFileStorageService }        from "../storage/HttpFileStorageService";
import { SubjectScopeResolver }          from "../storage/SubjectScopeResolver";
import { getAppLogger }                  from "../logging/appLogger";
import type { ILogger }                  from "../../Domain/ports/ILogger";
import type { IAdminService }            from "../../Domain/services/admin/IAdminService";
import type { IActivityLogService }      from "../../Domain/services/activityLog/IActivityLogService";
import type { IAssistantService }        from "../../Domain/services/assistant/IAssistantService";
import type { IAttendanceService }       from "../../Domain/services/attendance/IAttendanceService";
import type { IAuditService }            from "../../Domain/services/audit/IAuditService";
import type { IAuthService }             from "../../Domain/services/auth/IAuthService";
import type { ITwoFactorService }        from "../../Domain/services/auth/twofa/ITwoFactorService";
import type { IWebauthnService }         from "../../Domain/services/auth/webauthn/IWebauthnService";
import type { ILoginAnomalyService }     from "../../Domain/services/auth/login/ILoginAnomalyService";
import type { IFacultyAnalyticsService } from "../../Domain/services/analytics/IFacultyAnalyticsService";
import type { IDraftService }            from "../../Domain/services/draft/IDraftService";
import type { IFacultyManagerService }   from "../../Domain/services/facultyManager/IFacultyManagerService";
import type { IStudentImportService }    from "../../Domain/services/admin/IStudentImportService";
import type { DepartmentQuotaService } from "../../Application/services/admin/DepartmentQuotaService";
import type { IFormService }             from "../../Domain/services/form/IFormService";
import type { IFormStudentService }      from "../../Domain/services/form/IFormStudentService";
import type { IInstitutionService }      from "../../Domain/services/institution/IInstitutionService";
import type { IQuestionBankService }     from "../../Domain/services/knowledge/IQuestionBankService";
import type { IQuestionTagService }      from "../../Domain/services/knowledge/IQuestionTagService";
import type { IPracticalActivityService } from "../../Domain/services/knowledge/IPracticalActivityService";
import type { IQuizAvailabilityService } from "../../Domain/services/knowledge/IQuizAvailabilityService";
import type { IQuizService }             from "../../Domain/services/knowledge/IQuizService";
import type { IAgendaService }           from "../../Domain/services/agenda/IAgendaService";
import { AgendaService }                 from "../../Application/services/agenda/AgendaService";
import type { ISubmissionGradingService } from "../../Domain/services/knowledge/ISubmissionGradingService";
import type { IMaintenanceService }      from "../../Domain/services/maintenance/IMaintenanceService";
import type { IMaterialPublicTokenService } from "../../Domain/services/material/IMaterialPublicTokenService";
import type { IMaterialService }         from "../../Domain/services/material/IMaterialService";
import type { IMaterialArchiveService }  from "../../Domain/services/material/IMaterialArchiveService";
import type { INewsService }             from "../../Domain/services/news/INewsService";
import type { INotificationBaseService } from "../../Domain/services/notification/INotificationBaseService";
import type { IPostService }             from "../../Domain/services/post/IPostService";
import type { IPostTemplateService }     from "../../Domain/services/post/IPostTemplateService";
import type { IReportBaseService }       from "../../Domain/services/report/IReportBaseService";
import type { IScoreSheetService }       from "../../Domain/services/scoresheet/IScoreSheetService";
import type { IBulkGradeImportService }  from "../../Domain/services/scoresheet/IBulkGradeImportService";
import type { IScoresheetVersionService } from "../../Domain/services/scoresheet/version/IScoresheetVersionService";
import type { ISessionBaseService }      from "../../Domain/services/session/ISessionBaseService";
import type { IStudentBaseService }      from "../../Domain/services/student/IStudentBaseService";
import type { ISubjectService }          from "../../Domain/services/subject/ISubjectService";
import type { ISubjectTemplateService }  from "../../Domain/services/subject/ISubjectTemplateService";
import { buildSubjectTemplateServices } from "./services/buildSubjectTemplateServices";
import type { ITodoService }             from "../../Domain/services/todo/ITodoService";
import type { IOfficeHoursService }      from "../../Domain/services/officeHours/IOfficeHoursService";
import { buildAuthServices } from "./services/buildAuthServices";
import { buildSubjectServices } from "./services/buildSubjectServices";
import { buildAcademicServices } from "./services/buildAcademicServices";
import { buildContentServices } from "./services/buildContentServices";
import { buildFlashcardServices } from "./services/buildFlashcardServices";
import type { IFlashcardService } from "../../Domain/services/flashcard/IFlashcardService";
import type { IPublishedFlashcardService } from "../../Domain/services/flashcard/IPublishedFlashcardService";
import { buildKnowledgeServices } from "./services/buildKnowledgeServices";
import { buildAdminServices } from "./services/buildAdminServices";
import { buildDocumentServices } from "./services/buildDocumentServices";
import type { IDocumentService } from "../../Domain/services/documents/IDocumentService";
import type { IDocumentFolderService } from "../../Domain/services/documents/IDocumentFolderService";
import type { IDocumentTemplateService } from "../../Domain/services/documents/IDocumentTemplateService";
import type { RealtimeTokenService } from "../../Application/services/realtime/RealtimeTokenService";
import { buildDeckServices } from "./services/buildDeckServices";
import type { IDeckService } from "../../Domain/services/decks/IDeckService";
import type { DeckPdfClient } from "../../Application/services/decks/DeckPdfClient";
import type { InlineImageService } from "../../Application/services/media/InlineImageService";
import type { TapizTransferService } from "../../Application/services/transfer/TapizTransferService";
import type { IDeckFolderService } from "../../Domain/services/decks/IDeckFolderService";
import type { IPlanDefinitionService } from "../../Domain/services/plan/IPlanDefinitionService";
import { PlanDefinitionService } from "../../Application/services/plan/PlanDefinitionService";
import { buildInfraServices, type InfraServices } from "./services/buildInfraServices";
import type { IMailboxServiceClient } from "../../Domain/ports/IMailboxServiceClient";
import { HttpMailboxServiceClient } from "../mailbox/HttpMailboxServiceClient";
import { buildPlanningServices, type PlanningServices } from "./services/buildPlanningServices";
import { buildCalendarServices, type CalendarServices } from "./services/buildCalendarServices";
import { buildContentLibraryServices, type ContentLibraryServices } from "./services/buildContentLibraryServices";
import { buildApiKeyServices, type ApiKeyServices } from "./services/buildApiKeyServices";
import { ApiContractService } from "../../Application/services/apiContract/ApiContractService";
import { DataQualityService } from "../../Application/services/dataQuality/DataQualityService";
import { DataQualityRemediationService } from "../../Application/services/dataQuality/DataQualityRemediationService";
import { ApiUsageService } from "../../Application/services/apiUsage/ApiUsageService";
import { ApiUsageCounterStore } from "../cache/apiUsageCounters";
import type { IApiUsageService } from "../../Domain/services/apiUsage/IApiUsageService";
import type { IApiContractService } from "../../Domain/services/apiContract/IApiContractService";
import type { IDataQualityService } from "../../Domain/services/dataQuality/IDataQualityService";
import type { IDataQualityRemediationService } from "../../Domain/services/dataQuality/IDataQualityRemediationService";
import type { IResourceBookingService } from "../../Domain/services/resourceBooking/IResourceBookingService";
import { buildResourceBookingServices } from "./services/buildResourceBookingServices";
import type { ITimetableService } from "../../Domain/services/timetable/ITimetableService";
import type { TimetablePdfClient } from "../../Application/services/timetable/TimetablePdfClient";
import { buildTimetableServices } from "./services/buildTimetableServices";
import { WebhookService } from "../../Application/services/webhook/WebhookService";
import type { IWebhookService } from "../../Domain/services/webhook/IWebhookService";
import { SisSyncService } from "../../Application/services/sisSync/SisSyncService";
import type { ISisSyncService } from "../../Domain/services/sisSync/ISisSyncService";
import { buildCoursePreviewServices, type CoursePreviewServices } from "./services/buildCoursePreviewServices";
import type { ICourseHealthService } from "../../Domain/services/courseHealth/ICourseHealthService";
import { buildCourseHealthServices } from "./services/buildCourseHealthServices";
import { buildCourseDesignServices, type CourseDesignServices } from "./services/buildCourseDesignServices";

export interface AppServices extends PlanningServices, CalendarServices, ContentLibraryServices, ApiKeyServices, InfraServices, CoursePreviewServices, CourseDesignServices {
  logger:                  ILogger;
  authService:             IAuthService;
  todoService:             ITodoService;
  twoFactorService:        ITwoFactorService;
  webauthnService:         IWebauthnService;
  loginAnomalyService:     ILoginAnomalyService;
  assistantService:        IAssistantService;
  studentService:          IStudentBaseService;
  subjectService:          ISubjectService;
  subjectTemplateService:  ISubjectTemplateService;
  attendanceService:       IAttendanceService;
  sessionService:          ISessionBaseService;
  formService:             IFormService;
  formStudentService:      IFormStudentService;
  notificationService:     INotificationBaseService;
  scoreSheetService:       IScoreSheetService;
  bulkGradeImportService:  IBulkGradeImportService;
  postService:             IPostService;
  postTemplateService:     IPostTemplateService;
  materialService:         IMaterialService;
  materialArchiveService:  IMaterialArchiveService;
  materialPublicTokenService: IMaterialPublicTokenService;
  flashcardService:        IFlashcardService;
  publishedFlashcardService: IPublishedFlashcardService;
  quizService:             IQuizService;
  agendaService:           IAgendaService;
  quizAvailabilityService: IQuizAvailabilityService;
  bankService:             IQuestionBankService;
  questionTagService:      IQuestionTagService;
  practicalService:        IPracticalActivityService;
  submissionService:       ISubmissionGradingService;
  reportService:           IReportBaseService;
  sheetVersionService:     IScoresheetVersionService;
  maintenanceService:      IMaintenanceService;
  institutionService:      IInstitutionService;
  adminService:            IAdminService;
  fmService:               IFacultyManagerService;
  departmentQuotaService:  DepartmentQuotaService;
  studentImportService:    IStudentImportService;
  newsService:             INewsService;
  auditService:            IAuditService;
  draftService:            IDraftService;
  officeHoursService:      IOfficeHoursService;
  facultyAnalyticsService: IFacultyAnalyticsService;
  activityLogService:      IActivityLogService;
  documentService:         IDocumentService;
  documentFolderService:   IDocumentFolderService;
  documentTemplateService: IDocumentTemplateService;
  realtimeTokenService:    RealtimeTokenService;
  deckService:             IDeckService;
  deckFolderService:       IDeckFolderService;
  deckPdfClient:           DeckPdfClient;
  /** Shared by Decks and Docs — inline image upload / signed-URL resolution. */
  inlineImageService:      InlineImageService;
  tapizTransferService:    TapizTransferService;
  planDefinitionService:   IPlanDefinitionService;
  mailboxClient:           IMailboxServiceClient;
  resourceBookingService:  IResourceBookingService;
  timetableService:        ITimetableService;
  timetablePdfClient:      TimetablePdfClient;
  apiContractService:      IApiContractService;
  dataQualityService:      IDataQualityService;
  dataQualityRemediationService: IDataQualityRemediationService;
  apiUsageService:         IApiUsageService;
  webhookService:          IWebhookService;
  sisSyncService:          ISisSyncService;
  courseHealthService:     ICourseHealthService;
}

export function buildServices(r: AppRepositories, logger: ILogger = getAppLogger(), db: Db): AppServices {
  const emailService = new HttpEmailService({
    baseUrl: process.env.MAIL_SERVICE_URL    ?? "",
    secret:  process.env.MAIL_SERVICE_SECRET ?? "",
  });
  const storageService = new HttpFileStorageService({
    baseUrl: process.env.STORAGE_SERVICE_URL    ?? "",
    secret:  process.env.STORAGE_SERVICE_SECRET ?? "",
  });
  const mailboxClient = new HttpMailboxServiceClient({
    baseUrl: process.env.MAILBOX_SERVICE_URL    ?? "",
    secret:  process.env.MAILBOX_SERVICE_SECRET ?? "",
  });
  const planDefinitionService = new PlanDefinitionService(r.planDefinitionRepo);
  const auth = buildAuthServices(r, logger, emailService);
  const scopeResolver = new SubjectScopeResolver(db);
  const subject = buildSubjectServices(r, planDefinitionService, scopeResolver, logger);
  const academic = buildAcademicServices(r, logger, emailService);
  const content = buildContentServices(r, logger, storageService, scopeResolver);
  const { subjectTemplateService } = buildSubjectTemplateServices(subject.subjectService, r.subjectTemplateRepo);
  const knowledge = buildKnowledgeServices(r, logger, storageService, content.activityLogService, scopeResolver);
  const admin = buildAdminServices(r, logger, emailService);
  const documents = buildDocumentServices(r);
  const decks = buildDeckServices(r, logger, storageService, scopeResolver);
  const infra = buildInfraServices(r, logger, content.auditService, admin.reportService, emailService, db);
  const apiUsageCounters = new ApiUsageCounterStore();

  return {
    logger,
    ...auth,
    ...subject,
    subjectTemplateService,
    ...academic,
    ...content,
    ...buildFlashcardServices(r),
    ...knowledge,
    ...admin,
    ...documents,
    ...decks,
    planDefinitionService,
    ...infra,
    mailboxClient,
    ...buildPlanningServices(r),
    ...buildCalendarServices(r),
    ...buildContentLibraryServices(r),
    ...buildCoursePreviewServices(r),
    ...buildCourseHealthServices(r),
    ...buildCourseDesignServices(r),
    ...buildApiKeyServices(r, infra.integrationHealthService),
    ...buildResourceBookingServices(r, logger),
    ...buildTimetableServices(r, logger),
    agendaService: new AgendaService(r.agendaRepo),
    apiContractService: new ApiContractService(r.apiContractRepo, content.auditService),
    dataQualityService: new DataQualityService(r.dataQualityRepo, content.auditService),
    dataQualityRemediationService: new DataQualityRemediationService(r.dataQualityRepo, r.dataQualityRemediationRepo, content.auditService),
    apiUsageService: new ApiUsageService(r.apiUsageRepo, apiUsageCounters),
    webhookService: new WebhookService(r.webhookRepo),
    sisSyncService: new SisSyncService(r.sisSyncRepo, r.studentRepo, r.subjectBaseRepo, r.subjectEnrollmentRepo, r.facultyRepo),
  };
}
