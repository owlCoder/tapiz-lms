import * as di from "./imports";
import type { Hono } from "hono";
import type { Db } from "../db/index";
import { startAttendanceFlushWorker } from "../cache/attendanceBuffer";

export interface AppRouters {
  auth: Hono;
  attendance: Hono;
  assistant: Hono;
  form: Hono;
  material: Hono;
  notification: Hono;
  post: Hono;
  report: Hono;
  scoreSheet: Hono;
  session: Hono;
  student: Hono;
  subject: Hono;
  versionHistory: Hono;
  health: Hono;
  maintenance: Hono;
  knowledge: Hono;
  institution: Hono;
  admin: Hono;
  facultyManager: Hono;
}

export function buildContainer(db: Db): AppRouters {
  // ── Infrastructure: external adapters ───────────────────────────────────────
  const emailService = new di.HttpEmailService();

  // ── Infrastructure: institution + admin repositories (must be first — used by auth) ─────
  const universityRepo       = new di.UniversityRepository(db);
  const facultyRepo          = new di.FacultyRepository(db);
  const departmentRepo       = new di.DepartmentRepository(db);
  const chairRepo            = new di.ChairRepository(db);
  const superAdminRepo       = new di.SuperAdminRepository(db);
  const facultyManagerRepo   = new di.FacultyManagerRepository(db);

  // ── Application: plan (must be before auth) ──────────────────────────────────
  const planService = new di.PlanService(universityRepo, facultyRepo);

  // ── Infrastructure: repositories ────────────────────────────────────────────
  const assistantRepo         = new di.AssistantRepository(db);
  const notificationRepo      = new di.NotificationBaseRepository(db);
  const sessionRepo           = new di.SessionRepository(db);
  const studentRepo           = new di.StudentBaseRepository(db);
  const subjectAssistantRepo  = new di.SubjectAssistantBaseRepository(db);
  const sheetVersionRepo      = new di.SheetVersionBaseRepository(db);
  const subjectBaseRepo       = new di.SubjectBaseRepository(db);
  const subjectEnrollmentRepo = new di.SubjectEnrollmentRepository(db);
  const attendanceBaseRepo    = new di.AttendanceBaseRepository(db);
  const attendanceStatsRepo   = new di.AttendanceStatisticsRepository(db);
  const attendanceQueryRepo   = new di.AttendanceQueryService(db);
  const enrollmentChecker     = new di.EnrollmentChecker(db);
  const formBaseRepo          = new di.FormBaseRepository(db);
  const formResponseRepo      = new di.FormResponseRepository(db);
  const formPublicRepo        = new di.FormPublicRepository(db);
  const sheetBaseRepo         = new di.ScoreSheetBaseRepository(db);
  const columnRepo            = new di.ScoreColumnRepository(db);
  const rowRepo               = new di.ScoreRowRepository(db);
  const cellRepo              = new di.ScoreCellRepository(db);
  const studentSheetQueryRepo = new di.StudentSheetQueryRepository(db);
  const enrollmentQueryRepo   = new di.EnrollmentQueryRepository(db);

  // ── Application: helpers ────────────────────────────────────────────────────
  const accessHelper = new di.AccessHelper(subjectAssistantRepo);

  // ── Application: auth ───────────────────────────────────────────────────────
  const tokenService            = new di.TokenService(studentRepo, assistantRepo);
  const twoFactorService        = new di.TwoFactorService(studentRepo, assistantRepo, emailService, superAdminRepo);
  const studentAccountService   = new di.StudentAccountService(studentRepo, emailService);
  const assistantAccountService = new di.AssistantAccountService(assistantRepo, emailService);
  const loginService            = new di.LoginService(studentRepo, assistantRepo, twoFactorService, tokenService, planService, universityRepo, facultyRepo, superAdminRepo, facultyManagerRepo);
  const seedService             = new di.AssistantSeedService(assistantRepo);
  const authService = new di.AuthServiceFacade(
    studentAccountService, assistantAccountService,
    loginService, twoFactorService, seedService,
  );

  // ── Application: assistant ──────────────────────────────────────────────────
  const assistantBaseService = new di.AssistantBaseService(assistantRepo);
  const assistantService     = new di.AssistantServiceFacade(assistantBaseService);

  // ── Application: student ────────────────────────────────────────────────────
  const studentBaseService = new di.StudentBaseService(studentRepo);
  const studentService     = new di.StudentServiceFacade(studentBaseService);

  // ── Application: subject ────────────────────────────────────────────────────
  const subjectBaseService       = new di.SubjectBaseService(subjectBaseRepo, assistantRepo, subjectAssistantRepo);
  const subjectAssistantService  = new di.SubjectAssistantService(subjectAssistantRepo, subjectBaseRepo);
  const subjectEnrollmentService = new di.SubjectEnrollmentService(subjectBaseRepo, subjectEnrollmentRepo, subjectAssistantRepo, studentRepo);
  const subjectService = new di.SubjectServiceFacade(
    subjectBaseService, subjectAssistantService, subjectEnrollmentService,
  );

  // ── Application: attendance ─────────────────────────────────────────────────
  const attendanceCoreService  = new di.AttendanceBaseService(
    attendanceBaseRepo, enrollmentChecker, sessionRepo, studentRepo,
  );
  const attendanceStatsService = new di.AttendanceStatisticsService(attendanceStatsRepo);
  const attendanceService      = new di.AttendanceServiceFacade(attendanceCoreService, attendanceStatsService);

  // ── Application: session ─────────────────────────────────────────────────────
  const sessionService = new di.SessionService(
    sessionRepo, subjectBaseRepo, subjectAssistantRepo, subjectEnrollmentRepo,
    assistantRepo, emailService,
  );

  // ── Application: form ───────────────────────────────────────────────────────
  const formBaseService     = new di.FormBaseService(formBaseRepo);
  const formResponseService = new di.FormResponseService(formResponseRepo);
  const formPublicService   = new di.FormPublicService(formPublicRepo);
  const formService = new di.FormServiceFacade(formBaseService, formResponseService, formPublicService);

  // ── Application: notification ───────────────────────────────────────────────
  const notificationBaseService = new di.NotificationBaseService(notificationRepo, enrollmentQueryRepo, subjectAssistantRepo);
  const notificationService     = new di.NotificationServiceFacade(notificationBaseService);

  // ── Application: score sheet ─────────────────────────────────────────────────
  const sheetService        = new di.SheetService(sheetBaseRepo, subjectBaseRepo, assistantRepo, accessHelper, cellRepo, columnRepo, rowRepo);
  const columnService       = new di.ColumnService(columnRepo, sheetBaseRepo, accessHelper);
  const rowService          = new di.RowService(rowRepo, sheetBaseRepo, accessHelper);
  const cellService         = new di.CellService(cellRepo, rowRepo, accessHelper);
  const studentQueryService = new di.StudentSheetQueryService(studentSheetQueryRepo, sheetBaseRepo, subjectBaseRepo, subjectEnrollmentRepo);
  const enrollmentService   = new di.EnrollmentService(sheetBaseRepo, rowRepo, enrollmentQueryRepo, accessHelper);
  const transferService     = new di.TransferService(sheetBaseRepo, cellRepo, rowRepo, accessHelper);
  const scoreSheetService = new di.ScoreSheetServiceFacade(
    sheetService, columnService, rowService, cellService,
    studentQueryService, enrollmentService, transferService,
  );

  // ── Infrastructure: storage ─────────────────────────────────────────────────
  const fileStorageService = new di.HttpFileStorageService();

  // ── Application: post ───────────────────────────────────────────────────────
  const postRepo           = new di.PostRepository(db);
  const postAttachmentRepo = new di.PostAttachmentRepository(db);
  const postBaseService    = new di.PostBaseService(postRepo);
  const postAttachSvc      = new di.PostAttachmentService(postRepo, postAttachmentRepo, fileStorageService);
  const postService        = new di.PostServiceFacade(postBaseService, postAttachSvc);

  // ── Application: knowledge ───────────────────────────────────────────────────
  const questionBankRepo       = new di.QuestionBankRepository(db);
  const quizRepo               = new di.QuizRepository(db);
  const practicalRepo          = new di.PracticalActivityRepository(db);
  const quizBaseService        = new di.QuizBaseService(quizRepo, questionBankRepo, columnRepo, rowRepo, cellRepo);
  const practicalBaseService   = new di.PracticalActivityBaseService(practicalRepo, fileStorageService);
  const quizService            = new di.QuizFacade(quizBaseService);
  const practicalService       = new di.PracticalActivityFacade(practicalBaseService);

  // ── Application: material ────────────────────────────────────────────────────
  const materialRepo           = new di.MaterialRepository(db);
  const materialAttachmentRepo = new di.MaterialAttachmentRepository(db);
  const materialBaseService    = new di.MaterialBaseService(materialRepo);
  const materialAttachSvc      = new di.MaterialAttachmentService(materialRepo, materialAttachmentRepo, fileStorageService);
  const materialService        = new di.MaterialServiceFacade(materialBaseService, materialAttachSvc);

  // ── Application: institution ─────────────────────────────────────────────────
  const institutionService = new di.InstitutionService(universityRepo, facultyRepo, departmentRepo, chairRepo);

  // ── Application: admin ────────────────────────────────────────────────────────
  const adminService = new di.AdminService(superAdminRepo, facultyManagerRepo, assistantRepo, studentRepo, universityRepo, facultyRepo, departmentRepo, chairRepo);

  // ── Application: faculty manager service ─────────────────────────────────────
  const fmService = new di.FacultyManagerService(facultyManagerRepo, assistantRepo, studentRepo, departmentRepo, chairRepo, facultyRepo);

  // ── Application: other ──────────────────────────────────────────────────────
  const reportService       = new di.ReportBaseService(subjectAssistantRepo, attendanceQueryRepo);
  const sheetVersionService = new di.ScoresheetVersionBaseService(sheetVersionRepo);
  const maintenanceService  = new di.MaintenanceService();

  startAttendanceFlushWorker();

  return {
    auth:           di.createAuthRouter(authService, superAdminRepo, twoFactorService, facultyManagerRepo),
    attendance:     di.createAttendanceRouter(attendanceService),
    assistant:      di.createAssistantRouter(assistantService),
    form:           di.createFormRouter(formService),
    material:       di.createMaterialRouter(materialService),
    notification:   di.createNotificationRouter(notificationService),
    post:           di.createPostRouter(postService),
    report:         di.createReportRouter(reportService),
    scoreSheet:     di.createScoreSheetRouter(scoreSheetService),
    session:        di.createSessionRouter(sessionService),
    student:        di.createStudentRouter(studentService),
    subject:        di.createSubjectRouter(subjectService),
    versionHistory: di.createSheetVersionRouter(sheetVersionService),
    health:         di.createHealthRouter(),
    maintenance:    di.createMaintenanceRouter(maintenanceService),
    knowledge:      di.createKnowledgeRouter(quizService, practicalService),
    institution:    di.createInstitutionRouter(institutionService),
    admin:          di.createAdminRouter(adminService, institutionService),
    facultyManager: di.createFacultyManagerRouter(fmService),
  };
}
