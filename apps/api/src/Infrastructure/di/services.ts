import type { AppRepositories } from "./repositories";
import type { Db } from "../db/index";
import { HttpEmailService }              from "../email/HttpEmailService";
import { WeeklyDigestService }           from "../../Application/services/report/WeeklyDigestService";
import { HttpFileStorageService }        from "../storage/HttpFileStorageService";
import { HttpStorageAdminClient }        from "../storage/HttpStorageAdminClient";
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
import type { IFacultyAnalyticsService } from "../../Domain/services/analytics/IFacultyAnalyticsService";
import type { IDraftService }            from "../../Domain/services/draft/IDraftService";
import type { IFacultyManagerService }   from "../../Domain/services/facultyManager/IFacultyManagerService";
import type { DepartmentQuotaService } from "../../Application/services/admin/DepartmentQuotaService";
import type { IFormService }             from "../../Domain/services/form/IFormService";
import type { IFormStudentService }      from "../../Domain/services/form/IFormStudentService";
import type { IInstitutionService }      from "../../Domain/services/institution/IInstitutionService";
import type { IQuestionBankService }     from "../../Domain/services/knowledge/IQuestionBankService";
import type { IQuestionTagService }      from "../../Domain/services/knowledge/IQuestionTagService";
import type { IPracticalActivityService } from "../../Domain/services/knowledge/IPracticalActivityService";
import type { IQuizService }             from "../../Domain/services/knowledge/IQuizService";
import type { ISubmissionGradingService } from "../../Domain/services/knowledge/ISubmissionGradingService";
import type { IMaintenanceService }      from "../../Domain/services/maintenance/IMaintenanceService";
import type { IRetentionService }        from "../../Domain/services/maintenance/IRetentionService";
import { RetentionService }              from "../../Application/services/maintenance/RetentionService";
import type { IMaterialPublicTokenService } from "../../Domain/services/material/IMaterialPublicTokenService";
import type { IMaterialService }         from "../../Domain/services/material/IMaterialService";
import type { IMaterialArchiveService }  from "../../Domain/services/material/IMaterialArchiveService";
import type { INewsService }             from "../../Domain/services/news/INewsService";
import type { INotificationBaseService } from "../../Domain/services/notification/INotificationBaseService";
import type { IPostService }             from "../../Domain/services/post/IPostService";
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
import type { IStorageSettingsService }  from "../../Domain/services/storageSettings/IStorageSettingsService";
import { StorageSettingsService }        from "../../Application/services/storageSettings/StorageSettingsService";
import type { IOfficeHoursService }      from "../../Domain/services/officeHours/IOfficeHoursService";
import { buildAuthServices } from "./services/buildAuthServices";
import { buildSubjectServices } from "./services/buildSubjectServices";
import { buildAcademicServices } from "./services/buildAcademicServices";
import { buildContentServices } from "./services/buildContentServices";
import { buildKnowledgeServices } from "./services/buildKnowledgeServices";
import { buildAdminServices } from "./services/buildAdminServices";
import { buildDocumentServices } from "./services/buildDocumentServices";
import type { IDocumentService } from "../../Domain/services/documents/IDocumentService";
import type { IDocumentFolderService } from "../../Domain/services/documents/IDocumentFolderService";
import type { ILicenseService } from "../../Domain/services/license/ILicenseService";
import { LicenseService } from "../../Application/services/license/LicenseService";
import { LicenseMailClient } from "../../Application/services/license/LicenseMailClient";
import { StorageQuotaAlertService } from "../../Application/services/storage/StorageQuotaAlertService";
import { StorageQuotaAlertMailClient } from "../../Application/services/storage/StorageQuotaAlertMailClient";
import type { IPlanDefinitionService } from "../../Domain/services/plan/IPlanDefinitionService";
import { PlanDefinitionService } from "../../Application/services/plan/PlanDefinitionService";
import type { IInvoiceService } from "../../Domain/services/billing/IInvoiceService";
import { buildBillingServices } from "./services/buildBillingServices";
import type { IMailboxServiceClient } from "../../Domain/ports/IMailboxServiceClient";
import { HttpMailboxServiceClient } from "../mailbox/HttpMailboxServiceClient";
import { buildPlanningServices, type PlanningServices } from "./services/buildPlanningServices";
import { buildApiKeyServices, type ApiKeyServices } from "./services/buildApiKeyServices";

export interface AppServices extends PlanningServices, ApiKeyServices {
  logger:                  ILogger;
  authService:             IAuthService;
  todoService:             ITodoService;
  twoFactorService:        ITwoFactorService;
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
  materialService:         IMaterialService;
  materialArchiveService:  IMaterialArchiveService;
  materialPublicTokenService: IMaterialPublicTokenService;
  quizService:             IQuizService;
  bankService:             IQuestionBankService;
  questionTagService:      IQuestionTagService;
  practicalService:        IPracticalActivityService;
  submissionService:       ISubmissionGradingService;
  reportService:           IReportBaseService;
  sheetVersionService:     IScoresheetVersionService;
  maintenanceService:      IMaintenanceService;
  retentionService:        IRetentionService;
  institutionService:      IInstitutionService;
  adminService:            IAdminService;
  fmService:               IFacultyManagerService;
  departmentQuotaService:  DepartmentQuotaService;
  newsService:             INewsService;
  auditService:            IAuditService;
  draftService:            IDraftService;
  officeHoursService:      IOfficeHoursService;
  facultyAnalyticsService: IFacultyAnalyticsService;
  activityLogService:      IActivityLogService;
  documentService:         IDocumentService;
  documentFolderService:   IDocumentFolderService;
  licenseService:          ILicenseService;
  storageQuotaAlertService: StorageQuotaAlertService;
  planDefinitionService:   IPlanDefinitionService;
  invoiceService:          IInvoiceService;
  mailboxClient:           IMailboxServiceClient;
  storageSettingsService:  IStorageSettingsService;
  weeklyDigestService:     WeeklyDigestService;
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
  const { subjectTemplateService } = buildSubjectTemplateServices(subject.subjectService, academic.scoreSheetService, content.materialService);
  const knowledge = buildKnowledgeServices(r, logger, storageService, content.activityLogService, scopeResolver);
  const admin = buildAdminServices(r, logger);
  const documents = buildDocumentServices(r);
  const licenseMailClient = new LicenseMailClient({
    baseUrl: process.env.MAIL_SERVICE_URL ?? "",
    secret: process.env.MAIL_SERVICE_SECRET ?? "",
  });
  const storageAdminClient = new HttpStorageAdminClient({ baseUrl: process.env.STORAGE_SERVICE_URL ?? "" });
  const licenseService = new LicenseService(
    r.licenseRepo,
    r.facultyRepo,
    r.universityRepo,
    r.planDefinitionRepo,
    storageAdminClient,
    logger,
    r.invoiceRepo,
    licenseMailClient,
    content.auditService,
  );
  const billing = buildBillingServices(r, logger, licenseService, content.auditService);
  const storageSettingsService = new StorageSettingsService(r.facultyRepo, r.universityRepo, storageAdminClient, logger);
  const retentionService = new RetentionService(r.retentionRepo, logger);
  const storageQuotaAlertMailClient = new StorageQuotaAlertMailClient({
    baseUrl: process.env.MAIL_SERVICE_URL ?? "",
    secret: process.env.MAIL_SERVICE_SECRET ?? "",
  });
  const storageQuotaAlertService = new StorageQuotaAlertService(
    storageAdminClient,
    r.storageQuotaAlertRepo,
    r.facultyRepo,
    r.facultyManagerRepo,
    logger,
    storageQuotaAlertMailClient,
  );
  const weeklyDigestService = new WeeklyDigestService(r.assistantRepo, admin.reportService, emailService, logger);

  return {
    logger,
    ...auth,
    ...subject,
    subjectTemplateService,
    ...academic,
    ...content,
    ...knowledge,
    ...admin,
    ...documents,
    licenseService,
    planDefinitionService,
    ...billing,
    mailboxClient,
    storageSettingsService,
    storageQuotaAlertService,
    retentionService,
    weeklyDigestService,
    ...buildPlanningServices(r),
    ...buildApiKeyServices(r),
  };
}
