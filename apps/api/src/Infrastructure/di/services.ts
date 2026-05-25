import type { AppRepositories } from "./repositories";
import { HttpEmailService }              from "../email/HttpEmailService";
import { HttpFileStorageService }        from "../storage/HttpFileStorageService";
import { TokenService }                  from "../../Application/services/auth/token/TokenService";
import { TwoFactorService }              from "../../Application/services/auth/twofa/TwoFactorService";
import { StudentAccountService }         from "../../Application/services/auth/account/StudentAccountService";
import { AssistantAccountService }       from "../../Application/services/auth/account/AssistantAccountService";
import { LoginService }                  from "../../Application/services/auth/LoginService";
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
import { PostBaseService }               from "../../Application/services/post/PostBaseService";
import { PostAttachmentService }         from "../../Application/services/post/PostAttachmentService";
import { PostService }                   from "../../Application/services/post/PostService";
import { MaterialBaseService }           from "../../Application/services/material/MaterialBaseService";
import { MaterialAttachmentService }     from "../../Application/services/material/MaterialAttachmentService";
import { MaterialPublicTokenService }    from "../../Application/services/material/MaterialPublicTokenService";
import { MaterialService }               from "../../Application/services/material/MaterialService";
import { QuizService }                   from "../../Application/services/knowledge/QuizService";
import { QuestionBankService }           from "../../Application/services/knowledge/QuestionBankService";
import { QuestionTagService }            from "../../Application/services/knowledge/QuestionTagService";
import { PracticalActivityBaseService }  from "../../Application/services/knowledge/PracticalActivityBaseService";
import { ReportBaseService }             from "../../Application/services/report/ReportBaseService";
import { ScoresheetVersionBaseService }  from "../../Application/services/scoresheet/version/ScoresheetVersionBaseService";
import { MaintenanceService }            from "../../Application/services/maintenance/MaintenanceService";
import { InstitutionService }            from "../../Application/services/institution/InstitutionService";
import { AdminService }                  from "../../Application/services/admin/AdminService";
import { FacultyManagerService }         from "../../Application/services/facultyManager/FacultyManagerService";
import { TodoService }                   from "../../Application/services/todo/TodoService";
import { NewsService }                   from "../../Application/services/news/NewsService";
import { ConsoleLoggerService }          from "../logging/ConsoleLoggerService";
import { setAppLogger }                  from "../logging/appLogger";
import { setValkeyLogger }               from "../cache/valkeyClient";
import type { ILogger }                  from "../../Domain/ports/ILogger";

export interface AppServices {
  logger:                  ILogger;
  authService:             AuthService;
  todoService:             TodoService;
  twoFactorService:        TwoFactorService;
  assistantService:        AssistantBaseService;
  studentService:          StudentBaseService;
  subjectService:          SubjectService;
  attendanceService:       AttendanceService;
  sessionService:          SessionBaseService;
  formService:             FormService;
  notificationService:     NotificationBaseService;
  scoreSheetService:       ScoreSheetService;
  postService:             PostService;
  materialService:             MaterialService;
  materialPublicTokenService:  MaterialPublicTokenService;
  quizService:             QuizService;
  bankService:             QuestionBankService;
  questionTagService:      QuestionTagService;
  practicalService:        PracticalActivityBaseService;
  reportService:           ReportBaseService;
  sheetVersionService:     ScoresheetVersionBaseService;
  maintenanceService:      MaintenanceService;
  institutionService:      InstitutionService;
  adminService:            AdminService;
  fmService:               FacultyManagerService;
  newsService:             NewsService;
}

export function buildServices(r: AppRepositories): AppServices {
  const logger = new ConsoleLoggerService();
  setAppLogger(logger);
  setValkeyLogger(logger);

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
  const twoFactorService     = new TwoFactorService(r.studentRepo, r.assistantRepo, emailService, logger, r.superAdminRepo, r.facultyManagerRepo);
  const studentAccountSvc    = new StudentAccountService(r.studentRepo, emailService);
  const assistantAccountSvc  = new AssistantAccountService(r.assistantRepo, emailService);
  const loginService         = new LoginService(r.studentRepo, r.assistantRepo, twoFactorService, tokenService, planService, r.universityRepo, r.facultyRepo, r.superAdminRepo, r.facultyManagerRepo);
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
  const attendanceCoreSvc  = new AttendanceBaseService(r.attendanceBaseRepo, r.enrollmentChecker, r.sessionRepo, r.studentRepo);
  const attendanceStatsSvc = new AttendanceStatisticsService(r.attendanceStatsRepo);
  const attendanceService  = new AttendanceService(attendanceCoreSvc, attendanceStatsSvc);

  // ── Session ──────────────────────────────────────────────────────────────────
  const sessionService = new SessionBaseService(r.sessionRepo, r.subjectBaseRepo, r.subjectAssistantRepo, r.subjectEnrollmentRepo, logger, r.assistantRepo, emailService);

  // ── Form ─────────────────────────────────────────────────────────────────────
  const formService = new FormService(
    new FormBaseService(r.formBaseRepo),
    new FormResponseService(r.formResponseRepo),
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

  // ── Post ──────────────────────────────────────────────────────────────────────
  const postService = new PostService(
    new PostBaseService(r.postRepo),
    new PostAttachmentService(r.postRepo, r.postAttachmentRepo, storageService),
  );

  // ── Material ──────────────────────────────────────────────────────────────────
  const materialService = new MaterialService(
    new MaterialBaseService(r.materialRepo),
    new MaterialAttachmentService(r.materialRepo, r.materialAttachmentRepo, storageService),
  );
  const materialPublicTokenService = new MaterialPublicTokenService(r.materialRepo, r.materialAttachmentRepo, r.materialPublicTokenRepo, storageService);

  // ── Knowledge ─────────────────────────────────────────────────────────────────
  const bankService        = new QuestionBankService(r.questionBankRepo, r.questionBankRepo, r.questionBankRepo);
  const quizService        = new QuizService(r.quizRepo, r.quizRepo, r.quizRepo, r.questionBankRepo, r.columnRepo, r.rowRepo, r.cellRepo);
  const practicalService   = new PracticalActivityBaseService(r.practicalRepo, storageService);
  const questionTagService = new QuestionTagService(r.questionBankRepo, r.questionTagRepo, r.questionBankRepo);

  // ── Other ─────────────────────────────────────────────────────────────────────
  const reportService       = new ReportBaseService(r.subjectAssistantRepo, r.attendanceQueryRepo);
  const sheetVersionService = new ScoresheetVersionBaseService(r.sheetVersionRepo);
  const maintenanceService  = new MaintenanceService();
  const institutionService  = new InstitutionService(r.universityRepo, r.facultyRepo, r.departmentRepo, r.chairRepo);
  const adminService        = new AdminService(r.facultyManagerRepo, r.assistantRepo, r.studentRepo, r.facultyRepo);
  const fmService           = new FacultyManagerService(r.facultyManagerRepo, r.assistantRepo, r.studentRepo, r.departmentRepo, r.chairRepo, r.facultyRepo);

  const todoService = new TodoService(r.todoRepo);
  const newsService = new NewsService(r.newsRepo);

  return {
    logger,
    authService, twoFactorService, assistantService, studentService, subjectService,
    attendanceService, sessionService, formService, notificationService, scoreSheetService,
    postService, materialService, materialPublicTokenService, quizService, bankService, practicalService, questionTagService,
    reportService, sheetVersionService, maintenanceService, institutionService, adminService, fmService,
    todoService,
    newsService,
  };
}
