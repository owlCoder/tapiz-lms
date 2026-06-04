import type { AppRepositories } from "./repositories";
import { HttpEmailService }              from "../email/HttpEmailService";
import { HttpFileStorageService }        from "../storage/HttpFileStorageService";
import { TokenService }                  from "../../Application/services/auth/token/TokenService";
import { TwoFactorService }              from "../../Application/services/auth/twofa/TwoFactorService";
import { TotpSetupService }              from "../../Application/services/auth/twofa/TotpSetupService";
import { StudentAccountService }         from "../../Application/services/auth/account/StudentAccountService";
import { AssistantAccountService }       from "../../Application/services/auth/account/AssistantAccountService";
import { LoginService }                  from "../../Application/services/auth/LoginService";
import { TokenBuilderService }           from "../../Application/services/auth/TokenBuilderService";
import { AdminAuthService }              from "../../Application/services/auth/AdminAuthService";
import { AuthService }                   from "../../Application/services/auth/AuthService";
import { PlanService }                   from "../../Application/services/plan/PlanService";
import { AssistantBaseService }          from "../../Application/services/assistant/AssistantBaseService";
import { StudentBaseService }            from "../../Application/services/student/StudentBaseService";
import { SubjectBaseService }            from "../../Application/services/subject/SubjectBaseService";
import { SubjectAssistantService }       from "../../Application/services/subject/SubjectAssistantService";
import { SubjectEnrollmentService }      from "../../Application/services/subject/SubjectEnrollmentService";
import { SubjectService }                from "../../Application/services/subject/SubjectService";
import { AttendanceBaseService }         from "../../Application/services/attendance/AttendanceCoreService";
import { AttendanceStatisticsService }   from "../../Application/services/attendance/AttendanceStatisticsService";
import { AttendanceService }             from "../../Application/services/attendance/AttendanceService";
import { SessionBaseService }            from "../../Application/services/session/SessionBaseService";
import { FormBaseService }               from "../../Application/services/form/FormBaseService";
import { FormResponseService }           from "../../Application/services/form/FormResponseService";
import { FormPublicService }             from "../../Application/services/form/FormPublicService";
import { FormService }                   from "../../Application/services/form/FormService";
import { NotificationBaseService }       from "../../Application/services/notification/NotificationBaseService";
import { AccessHelper }                  from "../../Application/services/scoresheet/access_helper/AccessHelper";
import { SheetService }                  from "../../Application/services/scoresheet/SheetService";
import { ColumnService }                 from "../../Application/services/scoresheet/ColumnService";
import { RowService }                    from "../../Application/services/scoresheet/RowService";
import { CellService }                   from "../../Application/services/scoresheet/CellService";
import { StudentSheetQueryService }      from "../../Application/services/scoresheet/StudentSheetQueryService";
import { EnrollmentService }             from "../../Application/services/scoresheet/shared/EnrollmentService";
import { TransferService }               from "../../Application/services/scoresheet/transfer/TransferService";
import { ScoreSheetService }             from "../../Application/services/scoresheet/ScoreSheetService";
import { BulkGradeImportService }         from "../../Application/services/scoresheet/bulk_import/BulkGradeImportService";
import { PostBaseService }               from "../../Application/services/post/PostBaseService";
import { PostAttachmentService }         from "../../Application/services/post/PostAttachmentService";
import { PostService }                   from "../../Application/services/post/PostService";
import { MaterialBaseService }           from "../../Application/services/material/MaterialBaseService";
import { MaterialAttachmentService }     from "../../Application/services/material/MaterialAttachmentService";
import { MaterialPublicTokenService }    from "../../Application/services/material/MaterialPublicTokenService";
import { MaterialService }               from "../../Application/services/material/MaterialService";
import { QuizService }                   from "../../Application/services/knowledge/QuizService";
import { QuizCrudService }               from "../../Application/services/knowledge/QuizCrudService";
import { QuizAttemptService }            from "../../Application/services/knowledge/QuizAttemptService";
import { QuizAnalyticsService }          from "../../Application/services/knowledge/QuizAnalyticsService";
import { QuestionBankService }           from "../../Application/services/knowledge/QuestionBankService";
import { QuestionTagService }            from "../../Application/services/knowledge/QuestionTagService";
import { PracticalActivityBaseService }  from "../../Application/services/knowledge/PracticalActivityBaseService";
import { SubmissionGradingService }      from "../../Application/services/knowledge/SubmissionGradingService";
import { ReportBaseService }             from "../../Application/services/report/ReportBaseService";
import { ScoresheetVersionBaseService }  from "../../Application/services/scoresheet/version/ScoresheetVersionBaseService";
import { MaintenanceService }            from "../../Application/services/maintenance/MaintenanceService";
import { InstitutionService }            from "../../Application/services/institution/InstitutionService";
import { AdminService }                  from "../../Application/services/admin/AdminService";
import { FacultyManagerService }         from "../../Application/services/facultyManager/FacultyManagerService";
import { TodoService }                   from "../../Application/services/todo/TodoService";
import { NewsService }                   from "../../Application/services/news/NewsService";
import { AuditService }                  from "../../Application/services/audit/AuditService";
import { DraftService }                  from "../../Application/services/draft/DraftService";
import { OfficeHoursService }            from "../../Application/services/officeHours/OfficeHoursService";
import { FacultyAnalyticsService }       from "../../Application/services/analytics/FacultyAnalyticsService";
import { ActivityLogService }            from "../../Application/services/activityLog/ActivityLogService";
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
import type { IFormService }             from "../../Domain/services/form/IFormService";
import type { IInstitutionService }      from "../../Domain/services/institution/IInstitutionService";
import type { IQuestionBankService }     from "../../Domain/services/knowledge/IQuestionBankService";
import type { IQuestionTagService }      from "../../Domain/services/knowledge/IQuestionTagService";
import type { IPracticalActivityService } from "../../Domain/services/knowledge/IPracticalActivityService";
import type { IQuizService }             from "../../Domain/services/knowledge/IQuizService";
import type { ISubmissionGradingService } from "../../Domain/services/knowledge/ISubmissionGradingService";
import type { IMaintenanceService }      from "../../Domain/services/maintenance/IMaintenanceService";
import type { IMaterialPublicTokenService } from "../../Domain/services/material/IMaterialPublicTokenService";
import type { IMaterialService }         from "../../Domain/services/material/IMaterialService";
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
import type { ITodoService }             from "../../Domain/services/todo/ITodoService";
import type { IOfficeHoursService }      from "../../Domain/services/officeHours/IOfficeHoursService";

export interface AppServices {
  logger:                  ILogger;
  authService:             IAuthService;
  todoService:             ITodoService;
  twoFactorService:        ITwoFactorService;
  assistantService:        IAssistantService;
  studentService:          IStudentBaseService;
  subjectService:          ISubjectService;
  attendanceService:       IAttendanceService;
  sessionService:          ISessionBaseService;
  formService:             IFormService;
  notificationService:     INotificationBaseService;
  scoreSheetService:       IScoreSheetService;
  bulkGradeImportService:  IBulkGradeImportService;
  postService:             IPostService;
  materialService:         IMaterialService;
  materialPublicTokenService: IMaterialPublicTokenService;
  quizService:             IQuizService;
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
  newsService:             INewsService;
  auditService:            IAuditService;
  draftService:            IDraftService;
  officeHoursService:      IOfficeHoursService;
  facultyAnalyticsService: IFacultyAnalyticsService;
  activityLogService:      IActivityLogService;
}

export function buildServices(r: AppRepositories, logger: ILogger = getAppLogger()): AppServices {
  const emailService    = new HttpEmailService({
    baseUrl: process.env.MAIL_SERVICE_URL    ?? "",
    secret:  process.env.MAIL_SERVICE_SECRET ?? "",
  });
  const storageService  = new HttpFileStorageService({
    baseUrl: process.env.STORAGE_SERVICE_URL    ?? "",
    secret:  process.env.STORAGE_SERVICE_SECRET ?? "",
  });

  // ── Auth ────────────────────────────────────────────────────────────────────
  const planService          = new PlanService(r.universityRepo, r.facultyRepo);
  const tokenService         = new TokenService();
  const totpSetupService     = new TotpSetupService(r.studentRepo, r.assistantRepo);
  const twoFactorService     = new TwoFactorService(r.studentRepo, r.assistantRepo, emailService, logger, totpSetupService, r.superAdminRepo, r.facultyManagerRepo);
  const studentAccountSvc    = new StudentAccountService(r.studentRepo, emailService, r.studyProgramRepo);
  const assistantAccountSvc  = new AssistantAccountService(r.assistantRepo, emailService);
  const tokenBuilder         = new TokenBuilderService(tokenService, planService, r.universityRepo, r.facultyRepo);
  const loginService         = new LoginService(r.studentRepo, r.assistantRepo, twoFactorService, tokenBuilder, r.superAdminRepo, r.facultyManagerRepo, logger, r.loginCandidateRepo);
  const adminAuthService     = new AdminAuthService(twoFactorService, r.superAdminRepo, r.facultyManagerRepo, r.facultyRepo, r.universityRepo, tokenService, planService);
  const authService          = new AuthService(studentAccountSvc, assistantAccountSvc, loginService, twoFactorService, adminAuthService);

  // ── Assistant / Student ─────────────────────────────────────────────────────
  const assistantService = new AssistantBaseService(r.assistantRepo);
  const studentService   = new StudentBaseService(r.studentRepo);

  // ── Subject ──────────────────────────────────────────────────────────────────
  const accessHelper         = new AccessHelper(r.subjectAssistantRepo);
  const subjectBaseSvc       = new SubjectBaseService(r.subjectBaseRepo, r.assistantRepo, r.subjectAssistantRepo);
  const subjectAssistantSvc  = new SubjectAssistantService(r.subjectAssistantRepo, r.subjectBaseRepo);
  const subjectEnrollmentSvc = new SubjectEnrollmentService(r.subjectBaseRepo, r.subjectEnrollmentRepo, r.subjectAssistantRepo, r.studentRepo);
  const subjectService       = new SubjectService(subjectBaseSvc, subjectAssistantSvc, subjectEnrollmentSvc);

  // ── Attendance ───────────────────────────────────────────────────────────────
  const attendanceCoreSvc  = new AttendanceBaseService(r.attendanceBaseRepo, r.enrollmentChecker, r.sessionRepo, r.studentRepo, logger, r.subjectAssistantRepo);
  const attendanceStatsSvc = new AttendanceStatisticsService(r.attendanceStatsRepo, r.subjectAssistantRepo);
  const attendanceService  = new AttendanceService(attendanceCoreSvc, attendanceStatsSvc);

  // ── Session ──────────────────────────────────────────────────────────────────
  const sessionService = new SessionBaseService(r.sessionRepo, r.subjectBaseRepo, r.subjectAssistantRepo, r.subjectEnrollmentRepo, logger, r.assistantRepo, emailService);

  // ── Form ─────────────────────────────────────────────────────────────────────
  const formService = new FormService(
    new FormBaseService(r.formBaseRepo),
    new FormResponseService(r.formResponseRepo, r.formPublicRepo, r.formBaseRepo),
    new FormPublicService(r.formPublicRepo),
  );

  // ── Notification ─────────────────────────────────────────────────────────────
  const notificationService = new NotificationBaseService(r.notificationRepo, r.enrollmentQueryRepo, r.subjectAssistantRepo);

  // ── Score sheet ───────────────────────────────────────────────────────────────
  const sheetSvc        = new SheetService(r.sheetBaseRepo, r.subjectBaseRepo, r.assistantRepo, accessHelper, r.cellRepo, r.columnRepo, r.rowRepo);
  const columnSvc       = new ColumnService(r.columnRepo, r.sheetBaseRepo, accessHelper);
  const rowSvc          = new RowService(r.rowRepo, r.sheetBaseRepo, accessHelper);
  const cellSvc         = new CellService(r.cellRepo, r.rowRepo, accessHelper, r.sheetBaseRepo);
  const studentQuerySvc = new StudentSheetQueryService(r.studentSheetQueryRepo, r.sheetBaseRepo, r.subjectEnrollmentRepo);
  const enrollmentSvc   = new EnrollmentService(r.sheetBaseRepo, r.rowRepo, r.enrollmentQueryRepo, accessHelper);
  const transferSvc     = new TransferService(r.sheetBaseRepo, r.cellRepo, r.rowRepo, accessHelper);
  const scoreSheetService = new ScoreSheetService(sheetSvc, columnSvc, rowSvc, cellSvc, studentQuerySvc, enrollmentSvc, transferSvc);
  const bulkGradeImportService = new BulkGradeImportService(r.sheetBaseRepo, r.cellRepo, r.rowRepo, r.enrollmentQueryRepo, accessHelper);

  const activityLogService      = new ActivityLogService(r.activityLogRepo);

  // ── Post ──────────────────────────────────────────────────────────────────────
  const postService = new PostService(
    new PostBaseService(r.postRepo),
    new PostAttachmentService(r.postRepo, r.postAttachmentRepo, storageService, logger),
    notificationService,
    activityLogService,
  );

  // ── Material ──────────────────────────────────────────────────────────────────
  const materialService = new MaterialService(
    new MaterialBaseService(r.materialRepo),
    new MaterialAttachmentService(r.materialRepo, r.materialAttachmentRepo, storageService, logger),
    notificationService,
    activityLogService,
  );
  const materialPublicTokenService = new MaterialPublicTokenService(r.materialRepo, r.materialAttachmentRepo, r.materialPublicTokenRepo, storageService, logger);

  // ── Knowledge ─────────────────────────────────────────────────────────────────
  const bankService        = new QuestionBankService(r.questionBankRepo, r.questionBankRepo, r.questionRepo);
  const quizCrudService    = new QuizCrudService(r.quizReadRepo, r.quizWriteRepo);
  const quizAttemptService = new QuizAttemptService(r.quizReadRepo, r.quizAttemptRepo, r.columnRepo, r.rowRepo, r.cellRepo);
  const quizAnalyticsSvc   = new QuizAnalyticsService(r.quizReadRepo, r.quizAttemptRepo);
  const quizService        = new QuizService(quizCrudService, quizAttemptService, quizAnalyticsSvc, activityLogService);
  const practicalService   = new PracticalActivityBaseService(r.practicalRepo, storageService, logger);
  const submissionService  = new SubmissionGradingService(r.practicalRepo, storageService, logger);
  const questionTagService = new QuestionTagService(r.questionBankRepo, r.questionTagRepo, r.questionRepo);

  // ── Other ─────────────────────────────────────────────────────────────────────
  const reportService       = new ReportBaseService(r.subjectAssistantRepo, r.attendanceQueryRepo, logger);
  const sheetVersionService = new ScoresheetVersionBaseService(r.sheetVersionRepo);
  const maintenanceService  = new MaintenanceService();
  const institutionService  = new InstitutionService(r.universityRepo, r.facultyRepo, r.departmentRepo, r.chairRepo);
  const adminService        = new AdminService(r.facultyManagerRepo, r.assistantRepo, r.studentRepo, r.facultyRepo);
  const fmService           = new FacultyManagerService(r.facultyManagerRepo, r.assistantRepo, r.studentRepo, r.departmentRepo, r.chairRepo, r.facultyRepo, r.studyProgramRepo);

  const todoService         = new TodoService(r.todoRepo);
  const newsService         = new NewsService(r.newsRepo);
  const auditService        = new AuditService(r.auditRepo);
  const draftService            = new DraftService(r.draftRepo);
  const officeHoursService      = new OfficeHoursService(r.officeHoursRepo);
  const facultyAnalyticsService = new FacultyAnalyticsService(r.facultyAnalyticsRepo);

  return {
    logger,
    authService, twoFactorService, assistantService, studentService, subjectService,
    attendanceService, sessionService, formService, notificationService, scoreSheetService,
    bulkGradeImportService,
    postService, materialService, materialPublicTokenService, quizService, bankService, practicalService, submissionService, questionTagService,
    reportService, sheetVersionService, maintenanceService, institutionService, adminService, fmService,
    todoService,
    newsService,
    auditService,
    draftService,
    officeHoursService,
    facultyAnalyticsService,
    activityLogService,
  };
}
