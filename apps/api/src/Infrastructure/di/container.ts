import type { Hono } from "hono";
import type { Db } from "../db/index";
import { buildRepositories } from "./repositories";
import { buildServices } from "./services";
import { configureAttendanceBuffer, startAttendanceFlushWorker } from "../cache/attendanceBuffer";
import { QuizSubmitFlushService } from "../cache/quizSubmitFlush";
import { createLogger } from "../logging/logger";
import { setAppLogger } from "../logging/appLogger";
import { setValkeyLogger } from "../cache/valkeyClient";
import { createAuthRouter }           from "../../presentation/routes/auth/authRoutes";
import { createAttendanceRouter }     from "../../presentation/routes/attendance/attendanceRoutes";
import { createAssistantRouter }      from "../../presentation/routes/assistant/assistantRoutes";
import { createFormRouter }           from "../../presentation/routes/form/formRoutes";
import { createMaterialRouter }       from "../../presentation/routes/material/materialRoutes";
import { createPublicMaterialRouter } from "../../presentation/routes/material/materialPublicRoutes";
import { createFlashcardRouter }      from "../../presentation/routes/flashcard/flashcardRoutes";
import { createPublishedFlashcardRouter } from "../../presentation/routes/flashcard/publishedFlashcardRoutes";
import { createPublicFlashcardRouter } from "../../presentation/routes/flashcard/publicFlashcardRoutes";
import { createNotificationRouter }   from "../../presentation/routes/notification/notificationRoutes";
import { createPostRouter }           from "../../presentation/routes/post/postRoutes";
import { createReportRouter }         from "../../presentation/routes/report/reportRoutes";
import { createScoreSheetRouter }     from "../../presentation/routes/scoresheet/scoreSheetRoutes";
import { createSessionRouter }        from "../../presentation/routes/session/sessionRoutes";
import { createStudentRouter }        from "../../presentation/routes/student/studentRoutes";
import { createSubjectRouter }        from "../../presentation/routes/subject/subjectRoutes";
import { createSheetVersionRouter }   from "../../presentation/routes/scoresheet/scoresheetVersionRoutes";
import { createHealthRouter }         from "../../presentation/routes/system/healthRoutes";
import { createMaintenanceRouter }    from "../../presentation/routes/system/maintenanceRoutes";
import { createRetentionRouter }      from "../../presentation/routes/system/retentionRoutes";
import { createStorageQuotaAlertRouter } from "../../presentation/routes/storage/storageQuotaAlertRoutes";
import { createWeeklyDigestCronRouter } from "../../presentation/routes/report/weeklyDigestCronRoutes";
import { createDigestCronRouter } from "../../presentation/routes/report/digestCronRoutes";
import { createKnowledgeRouter }      from "../../presentation/routes/knowledge/knowledgeRoutes";
import { createInstitutionRouter }    from "../../presentation/routes/institution/institutionRoutes";
import { createAdminRouter }          from "../../presentation/routes/admin/adminRoutes";
import { createDepartmentQuotaRouter } from "../../presentation/routes/admin/departmentQuotaRoutes";
import { createStudentImportRouter } from "../../presentation/routes/admin/studentImportRoutes";
import { createFacultyManagerRouter } from "../../presentation/routes/faculty-manager/facultyManagerRoutes";
import { createOAuthRouter }          from "../../presentation/routes/oauth/oauthRoutes";
import { createTodoRouter }           from "../../presentation/routes/todo/todoRoutes";
import { createNewsRouter }           from "../../presentation/routes/news/newsRoutes";
import { createAuditRouter }          from "../../presentation/routes/audit/auditRoutes";
import { createDraftRouter }          from "../../presentation/routes/draft/draftRoutes";
import { createOfficeHoursRouter }    from "../../presentation/routes/officeHours/officeHoursRoutes";
import { createResourceBookingRouter } from "../../presentation/routes/resourceBooking/resourceBookingRoutes";
import { createTimetableRouter } from "../../presentation/routes/timetable/timetableRoutes";
import { createActivityLogRouter }    from "../../presentation/routes/activityLog/activityLogRoutes";
import { createDocumentRouter }       from "../../presentation/routes/documents/documentRoutes";
import { createDocumentFolderRouter } from "../../presentation/routes/documents/documentFolderRoutes";
import { createDeckRouter }           from "../../presentation/routes/decks/deckRoutes";
import { createDeckFolderRouter }     from "../../presentation/routes/decks/deckFolderRoutes";
import { createPlanRouter }          from "../../presentation/routes/plan/planRoutes";
import { createAdminLicenseRouter }  from "../../presentation/routes/admin/adminLicenseRoutes";
import { createAdminPlanRouter }     from "../../presentation/routes/admin/adminPlanRoutes";
import { createLicenseRouter }       from "../../presentation/routes/license/licenseRoutes";
import { createBillingRouter }        from "../../presentation/routes/billing/billingRoutes";
import { createBillingUsageSnapshotCronRouter } from "../../presentation/routes/billing/billingUsageSnapshotCronRoutes";
import { createMailboxRouter }        from "../../presentation/routes/mailbox/mailboxRoutes";
import { createStorageSettingsRouter } from "../../presentation/routes/storageSettings/storageSettingsRoutes";
import { createExamRouter }            from "../../presentation/routes/exam/examRoutes";
import { createTeamRouter }            from "../../presentation/routes/team/teamRoutes";
import { createSyllabusRouter }        from "../../presentation/routes/syllabus/syllabusRoutes";
import { createApiKeyRouter }          from "../../presentation/routes/apiKey/apiKeyRoutes";
import { createIntegrationRouter }     from "../../presentation/routes/integration/integrationRoutes";
import { createAgendaRouter }          from "../../presentation/routes/agenda/agendaRoutes";
import { createApiContractRouter, createApiSubscriptionRouter } from "../../presentation/routes/apiContract/apiContractRoutes";
import { createDataQualityRouter } from "../../presentation/routes/dataQuality/dataQualityRoutes";
import { createApiUsageRouter } from "../../presentation/routes/apiUsage/apiUsageRoutes";
import { createSisSyncRouter } from "../../presentation/routes/sisSync/sisSyncRoutes";
import { createWebhookRouter } from "../../presentation/routes/webhook/webhookRoutes";
import { configureSessionFamilyAccess } from "../../Application/services/auth/token/sessionFamilyAccess";
import { createCoursePreviewRouter } from "../../presentation/routes/coursePreview/coursePreviewRoutes";
import { createCourseHealthRouter } from "../../presentation/routes/courseHealth/courseHealthRoutes";
import { createCourseDesignRouter } from "../../presentation/routes/courseDesign/courseDesignRoutes";

import type { IPlanDefinitionService } from "../../Domain/services/plan/IPlanDefinitionService";

export interface AppContainer {
  routers: AppRouters;
  planDefinitionService: IPlanDefinitionService;
  quizSubmitFlush: QuizSubmitFlushService;
}

export interface AppRouters {
  auth:              Hono;
  attendance:        Hono;
  assistant:      Hono;
  form:           Hono;
  material:       Hono;
  publicMaterial: Hono;
  flashcard:       Hono;
  publishedFlashcard: Hono;
  publicFlashcard: Hono;
  notification:   Hono;
  post:           Hono;
  report:         Hono;
  scoreSheet:     Hono;
  session:        Hono;
  student:        Hono;
  subject:        Hono;
  versionHistory: Hono;
  health:         Hono;
  maintenance:    Hono;
  retention:      Hono;
  storageQuotaAlert: Hono;
  weeklyDigestCron: Hono;
  digestCron: Hono;
  knowledge:      Hono;
  institution:    Hono;
  admin:          Hono;
  departmentQuota: Hono;
  studentImport: Hono;
  facultyManager: Hono;
  oauth:          Hono;
  todos:          Hono;
  news:           Hono;
  audit:          Hono;
  draft:          Hono;
  officeHours:    Hono;
  resourceBooking: Hono;
  timetable:       Hono;
  activityLog:    Hono;
  documents:      Hono;
  documentFolders: Hono;
  decks:          Hono;
  deckFolders:    Hono;
  plans:           Hono;
  adminLicenses:   Hono;
  adminPlans:      Hono;
  licenses:        Hono;
  billing:         Hono;
  billingUsageSnapshotCron: Hono;
  mailbox:         Hono;
  storageSettings: Hono;
  exams:           Hono;
  teams:           Hono;
  syllabus:        Hono;
  apiKeys:         Hono;
  integrations:    Hono;
  agenda:          Hono;
  apiContracts:     Hono;
  apiSubscriptions: Hono;
  dataQuality:      Hono;
  apiUsage:         Hono;
  webhooks:         Hono;
  sisSync:           Hono;
  coursePreview:     Hono;
  courseHealth:      Hono;
  courseDesign:      Hono;
}

export function buildContainer(db: Db): AppContainer {
  const logger = createLogger();
  setAppLogger(logger);
  setValkeyLogger(logger);

  const repos    = buildRepositories(db, logger);
  const services = buildServices(repos, logger, db);
  configureSessionFamilyAccess((userId, role, familyId) => repos.refreshTokenRepo.isFamilyRevoked(userId, role, familyId));
  configureAttendanceBuffer({ db, logger: services.logger });
  const quizSubmitFlush = new QuizSubmitFlushService({
    db,
    logger:       services.logger,
    scoreCellRepo: repos.cellRepo,
  });

  const routers: AppRouters = {
    auth:            createAuthRouter(services.authService, services.twoFactorService, services.webauthnService, services.loginAnomalyService),
    attendance:      createAttendanceRouter(services.attendanceService),
    assistant:      createAssistantRouter(services.assistantService),
    form:           createFormRouter(services.formService, services.formStudentService),
    material:       createMaterialRouter(services.materialService, services.materialPublicTokenService, services.materialArchiveService),
    publicMaterial: createPublicMaterialRouter(services.materialPublicTokenService),
    flashcard:       createFlashcardRouter(services.flashcardService),
    publishedFlashcard: createPublishedFlashcardRouter(services.publishedFlashcardService),
    publicFlashcard: createPublicFlashcardRouter(services.flashcardService),
    notification:   createNotificationRouter(services.notificationService),
    post:           createPostRouter(services.postService, services.postTemplateService),
    report:         createReportRouter(services.reportService),
    scoreSheet:     createScoreSheetRouter(services.scoreSheetService, services.bulkGradeImportService),
    session:        createSessionRouter(services.sessionService),
    student:        createStudentRouter(services.studentService),
    subject:        createSubjectRouter(services.subjectService, services.subjectTemplateService),
    versionHistory: createSheetVersionRouter(services.sheetVersionService),
    health:         createHealthRouter(services.logger, services.integrationHealthService),
    maintenance:    createMaintenanceRouter(services.maintenanceService),
    retention:      createRetentionRouter(services.retentionService),
    storageQuotaAlert: createStorageQuotaAlertRouter(services.storageQuotaAlertService),
    weeklyDigestCron: createWeeklyDigestCronRouter(services.weeklyDigestService),
    digestCron: createDigestCronRouter(services.digestService),
    knowledge:      createKnowledgeRouter(services.quizService, services.bankService, services.practicalService, services.submissionService, services.questionTagService, services.quizAvailabilityService, quizSubmitFlush),
    institution:    createInstitutionRouter(services.institutionService, repos.studyProgramRepo, services.auditService),
    admin:          createAdminRouter(services.adminService, services.institutionService, services.auditService),
    departmentQuota: createDepartmentQuotaRouter(services.departmentQuotaService, repos.departmentRepo),
    studentImport:  createStudentImportRouter(services.studentImportService),
    facultyManager: createFacultyManagerRouter(services.fmService, services.auditService, services.facultyAnalyticsService),
    oauth:          createOAuthRouter(repos.oauthProfileRepo, repos.oauthGrantRepo),
    todos:          createTodoRouter(services.todoService),
    news:           createNewsRouter(services.newsService),
    audit:          createAuditRouter(services.auditService),
    draft:          createDraftRouter(services.draftService),
    officeHours:    createOfficeHoursRouter(services.officeHoursService),
    resourceBooking: createResourceBookingRouter(services.resourceBookingService),
    timetable:       createTimetableRouter(services.timetableService, services.timetablePdfClient),
    activityLog:    createActivityLogRouter(services.activityLogService),
    documents:      createDocumentRouter(services.documentService, services.inlineImageService, services.realtimeTokenService, services.tapizTransferService, services.documentTemplateService),
    documentFolders: createDocumentFolderRouter(services.documentFolderService),
    decks:          createDeckRouter(services.deckService, services.deckPdfClient, services.inlineImageService, services.tapizTransferService, services.realtimeTokenService),
    deckFolders:    createDeckFolderRouter(services.deckFolderService),
    plans:           createPlanRouter(services.planDefinitionService),
    adminLicenses:   createAdminLicenseRouter(services.licenseService),
    adminPlans:      createAdminPlanRouter(services.planDefinitionService),
    licenses:        createLicenseRouter(services.licenseService),
    billing:         createBillingRouter(services.invoiceService),
    billingUsageSnapshotCron: createBillingUsageSnapshotCronRouter(services.invoiceService, services.invoiceDunningService),
    mailbox:         createMailboxRouter(services.mailboxClient),
    storageSettings: createStorageSettingsRouter(services.storageSettingsService),
    exams:           createExamRouter(services.examService),
    teams:           createTeamRouter(services.teamService),
    syllabus:        createSyllabusRouter(services.syllabusService),
    apiKeys:         createApiKeyRouter(services.apiKeyService),
    integrations:    createIntegrationRouter(services.integrationService, services.apiKeyService, services.apiContractService, services.apiUsageService),
    agenda:          createAgendaRouter(services.agendaService),
    apiContracts:    createApiContractRouter(services.apiContractService),
    apiSubscriptions: createApiSubscriptionRouter(services.apiContractService),
    dataQuality:     createDataQualityRouter(services.dataQualityService, services.dataQualityRemediationService),
    apiUsage:        createApiUsageRouter(services.apiUsageService),
    webhooks:        createWebhookRouter(services.webhookService),
    sisSync:         createSisSyncRouter(services.sisSyncService),
    coursePreview:   createCoursePreviewRouter(services.coursePreviewService),
    courseHealth:    createCourseHealthRouter(services.courseHealthService),
    courseDesign:    createCourseDesignRouter(services.courseDesignService),
  };
  return { routers, planDefinitionService: services.planDefinitionService, quizSubmitFlush };
}

export function startWorkers(quizSubmitFlush: QuizSubmitFlushService): void {
  startAttendanceFlushWorker();
  quizSubmitFlush.startWorker();
}
