import { DataSource } from "typeorm";
import * as di from "./imports";
import type { Hono } from "hono";
import { startAttendanceFlushWorker } from "../cache/attendanceBuffer";

export interface AppRouters {
  auth: Hono;
  attendance: Hono;
  assistant: Hono;
  form: Hono;
  notification: Hono;
  report: Hono;
  scoreSheet: Hono;
  session: Hono;
  student: Hono;
  subject: Hono;
  versionHistory: Hono;
  health: Hono;
  maintenance: Hono;
}

export function buildContainer(dataSource: DataSource): AppRouters {
  // ── Infrastructure: external adapters ───────────────────────────────────────
  const emailService = new di.HttpEmailService();

  // ── Infrastructure: repositories ────────────────────────────────────────────
  const assistantRepo         = new di.AssistantRepository(dataSource);
  const notificationRepo      = new di.NotificationBaseRepository(dataSource);
  const sessionRepo           = new di.SessionRepository(dataSource);
  const studentRepo           = new di.StudentBaseRepository(dataSource);
  const subjectAssistantRepo  = new di.SubjectAssistantBaseRepository(dataSource);
  const sheetVersionRepo      = new di.SheetVersionBaseRepository(dataSource);
  const subjectBaseRepo       = new di.SubjectBaseRepository(dataSource);
  const subjectEnrollmentRepo = new di.SubjectEnrollmentRepository(dataSource);
  const attendanceBaseRepo    = new di.AttendanceBaseRepository(dataSource);
  const attendanceStatsRepo   = new di.AttendanceStatisticsRepository(dataSource);
  const attendanceQueryRepo   = new di.AttendanceQueryService(dataSource);
  const enrollmentChecker     = new di.EnrollmentChecker(dataSource);
  const formBaseRepo          = new di.FormBaseRepository(dataSource);
  const formResponseRepo      = new di.FormResponseRepository(dataSource);
  const formPublicRepo        = new di.FormPublicRepository(dataSource);
  const sheetBaseRepo         = new di.ScoreSheetBaseRepository(dataSource);
  const columnRepo            = new di.ScoreColumnRepository(dataSource);
  const rowRepo               = new di.ScoreRowRepository(dataSource);
  const cellRepo              = new di.ScoreCellRepository(dataSource);
  const studentSheetQueryRepo = new di.StudentSheetQueryRepository(dataSource);
  const enrollmentQueryRepo   = new di.EnrollmentQueryRepository(dataSource);

  // ── Application: helpers ────────────────────────────────────────────────────
  const accessHelper = new di.AccessHelper(subjectAssistantRepo);

  // ── Application: auth ───────────────────────────────────────────────────────
  const tokenService            = new di.TokenService(studentRepo, assistantRepo);
  const twoFactorService        = new di.TwoFactorService(studentRepo, assistantRepo, emailService);
  const studentAccountService   = new di.StudentAccountService(studentRepo, emailService);
  const assistantAccountService = new di.AssistantAccountService(assistantRepo, emailService);
  const loginService            = new di.LoginService(studentRepo, assistantRepo, twoFactorService, tokenService);
  const seedService             = new di.AssistantSeedService(assistantRepo);
  const authService = new di.AuthServiceFacade(
    studentAccountService,
    assistantAccountService,
    loginService,
    twoFactorService,
    seedService,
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
  const subjectEnrollmentService = new di.SubjectEnrollmentService(subjectBaseRepo, subjectEnrollmentRepo, subjectAssistantRepo);
  const subjectService = new di.SubjectServiceFacade(
    subjectBaseService,
    subjectAssistantService,
    subjectEnrollmentService,
  );

  // ── Application: attendance ─────────────────────────────────────────────────
  const attendanceCoreService  = new di.AttendanceBaseService(
    attendanceBaseRepo, enrollmentChecker, sessionRepo,
    studentRepo, subjectBaseRepo, notificationRepo,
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
  const notificationBaseService = new di.NotificationBaseService(notificationRepo);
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

  // ── Application: other ──────────────────────────────────────────────────────
  const reportService       = new di.ReportBaseService(subjectAssistantRepo, attendanceQueryRepo);
  const sheetVersionService = new di.ScoresheetVersionBaseService(sheetVersionRepo);
  const maintenanceService  = new di.MaintenanceService();

  // ── Start attendance flush worker ────────────────────────────────────────────
  startAttendanceFlushWorker(dataSource);

  // ── Presentation: routers ───────────────────────────────────────────────────
  return {
    auth:           di.createAuthRouter(authService),
    attendance:     di.createAttendanceRouter(attendanceService),
    assistant:      di.createAssistantRouter(assistantService),
    form:           di.createFormRouter(formService),
    notification:   di.createNotificationRouter(notificationService),
    report:         di.createReportRouter(reportService),
    scoreSheet:     di.createScoreSheetRouter(scoreSheetService),
    session:        di.createSessionRouter(sessionService),
    student:        di.createStudentRouter(studentService),
    subject:        di.createSubjectRouter(subjectService),
    versionHistory: di.createSheetVersionRouter(sheetVersionService),
    health:         di.createHealthRouter(),
    maintenance:    di.createMaintenanceRouter(maintenanceService),
  };
}
