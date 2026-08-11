import type { Hono } from "hono";
import type { Db } from "../db/index";
import { buildRepositories } from "./repositories";
import { buildServices } from "./services";
import { configureAttendanceBuffer, startAttendanceFlushWorker } from "../cache/attendanceBuffer";
import { configureQuizSubmitBuffer, startQuizSubmitFlushWorker } from "../cache/quizSubmitFlush";
import { createLogger } from "../logging/logger";
import { setAppLogger } from "../logging/appLogger";
import { setValkeyLogger } from "../cache/valkeyClient";
import { createAuthRouter }           from "../../Presentation/routes/auth/authRoutes";
import { createAttendanceRouter }     from "../../Presentation/routes/attendance/attendanceRoutes";
import { createAssistantRouter }      from "../../Presentation/routes/assistant/assistantRoutes";
import { createFormRouter }           from "../../Presentation/routes/form/formRoutes";
import { createMaterialRouter }       from "../../Presentation/routes/material/materialRoutes";
import { createPublicMaterialRouter } from "../../Presentation/routes/material/materialPublicRoutes";
import { createFlashcardRouter }      from "../../Presentation/routes/flashcard/flashcardRoutes";
import { createPublishedFlashcardRouter } from "../../Presentation/routes/flashcard/publishedFlashcardRoutes";
import { createPublicFlashcardRouter } from "../../Presentation/routes/flashcard/publicFlashcardRoutes";
import { createNotificationRouter }   from "../../Presentation/routes/notification/notificationRoutes";
import { createPostRouter }           from "../../Presentation/routes/post/postRoutes";
import { createReportRouter }         from "../../Presentation/routes/report/reportRoutes";
import { createScoreSheetRouter }     from "../../Presentation/routes/scoresheet/scoreSheetRoutes";
import { createSessionRouter }        from "../../Presentation/routes/session/sessionRoutes";
import { createStudentRouter }        from "../../Presentation/routes/student/studentRoutes";
import { createSubjectRouter }        from "../../Presentation/routes/subject/subjectRoutes";
import { createSheetVersionRouter }   from "../../Presentation/routes/scoresheet/scoresheetVersionRoutes";
import { createHealthRouter }         from "../../Presentation/routes/system/healthRoutes";
import { createMaintenanceRouter }    from "../../Presentation/routes/system/maintenanceRoutes";
import { createRetentionRouter }      from "../../Presentation/routes/system/retentionRoutes";
import { createStorageQuotaAlertRouter } from "../../Presentation/routes/storage/storageQuotaAlertRoutes";
import { createWeeklyDigestCronRouter } from "../../Presentation/routes/report/weeklyDigestCronRoutes";
import { createDigestCronRouter } from "../../Presentation/routes/report/digestCronRoutes";
import { createKnowledgeRouter }      from "../../Presentation/routes/knowledge/knowledgeRoutes";
import { createInstitutionRouter }    from "../../Presentation/routes/institution/institutionRoutes";
import { createAdminRouter }          from "../../Presentation/routes/admin/adminRoutes";
import { createDepartmentQuotaRouter } from "../../Presentation/routes/admin/departmentQuotaRoutes";
import { createStudentImportRouter } from "../../Presentation/routes/admin/studentImportRoutes";
import { createFacultyManagerRouter } from "../../Presentation/routes/faculty-manager/facultyManagerRoutes";
import { createOAuthRouter }          from "../../Presentation/routes/oauth/oauthRoutes";
import { createTodoRouter }           from "../../Presentation/routes/todo/todoRoutes";
import { createNewsRouter }           from "../../Presentation/routes/news/newsRoutes";
import { createAuditRouter }          from "../../Presentation/routes/audit/auditRoutes";
import { createDraftRouter }          from "../../Presentation/routes/draft/draftRoutes";
import { createOfficeHoursRouter }    from "../../Presentation/routes/officeHours/officeHoursRoutes";
import { createResourceBookingRouter } from "../../Presentation/routes/resourceBooking/resourceBookingRoutes";
import { createTimetableRouter } from "../../Presentation/routes/timetable/timetableRoutes";
import { createActivityLogRouter }    from "../../Presentation/routes/activityLog/activityLogRoutes";
import { createDocumentRouter }       from "../../Presentation/routes/documents/documentRoutes";
import { createDocumentFolderRouter } from "../../Presentation/routes/documents/documentFolderRoutes";
import { createDeckRouter }           from "../../Presentation/routes/decks/deckRoutes";
import { createDeckFolderRouter }     from "../../Presentation/routes/decks/deckFolderRoutes";
import { createPlanRouter }          from "../../Presentation/routes/plan/planRoutes";
import { createAdminLicenseRouter }  from "../../Presentation/routes/admin/adminLicenseRoutes";
import { createAdminPlanRouter }     from "../../Presentation/routes/admin/adminPlanRoutes";
import { createLicenseRouter }       from "../../Presentation/routes/license/licenseRoutes";
import { createBillingRouter }        from "../../Presentation/routes/billing/billingRoutes";
import { createBillingUsageSnapshotCronRouter } from "../../Presentation/routes/billing/billingUsageSnapshotCronRoutes";
import { createMailboxRouter }        from "../../Presentation/routes/mailbox/mailboxRoutes";
import { createStorageSettingsRouter } from "../../Presentation/routes/storageSettings/storageSettingsRoutes";
import { createExamRouter }            from "../../Presentation/routes/exam/examRoutes";
import { createTeamRouter }            from "../../Presentation/routes/team/teamRoutes";
import { createSyllabusRouter }        from "../../Presentation/routes/syllabus/syllabusRoutes";
import { createApiKeyRouter }          from "../../Presentation/routes/apiKey/apiKeyRoutes";
import { createIntegrationRouter }     from "../../Presentation/routes/integration/integrationRoutes";
import { createAgendaRouter }          from "../../Presentation/routes/agenda/agendaRoutes";
import { createApiContractRouter, createApiSubscriptionRouter } from "../../Presentation/routes/apiContract/apiContractRoutes";
import { createDataQualityRouter } from "../../Presentation/routes/dataQuality/dataQualityRoutes";
import { createApiUsageRouter } from "../../Presentation/routes/apiUsage/apiUsageRoutes";
import { createSisSyncRouter } from "../../Presentation/routes/sisSync/sisSyncRoutes";
import { createWebhookRouter } from "../../Presentation/routes/webhook/webhookRoutes";
import { configureSessionFamilyAccess } from "../../Application/services/auth/token/sessionFamilyAccess";
import { createCoursePreviewRouter } from "../../Presentation/routes/coursePreview/coursePreviewRoutes";
import { createCourseHealthRouter } from "../../Presentation/routes/courseHealth/courseHealthRoutes";
import { createCourseDesignRouter } from "../../Presentation/routes/courseDesign/courseDesignRoutes";

import type { IPlanDefinitionService } from "../../Domain/services/plan/IPlanDefinitionService";

export interface AppContainer {
  routers: AppRouters;
  planDefinitionService: IPlanDefinitionService;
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
  configureQuizSubmitBuffer({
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
    knowledge:      createKnowledgeRouter(services.quizService, services.bankService, services.practicalService, services.submissionService, services.questionTagService, services.quizAvailabilityService),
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
  return { routers, planDefinitionService: services.planDefinitionService };
}

export function startWorkers(): void {
  startAttendanceFlushWorker();
  startQuizSubmitFlushWorker();
}
