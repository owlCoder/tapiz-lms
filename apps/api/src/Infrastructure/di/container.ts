// src/Infrastructure/di/container.ts
import { DataSource } from "typeorm";
import * as di from "./imports";
import type { Hono } from "hono";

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
}

export function buildContainer(dataSource: DataSource): AppRouters {
  // Infrastructure external services
  const emailService = new di.HttpEmailService();

  // Database query services
  const attendanceQueryService = new di.AttendanceQueryService(dataSource);

  // Database repositories – existing
  const assistantRepo        = new di.AssistantRepository(dataSource);
  const notificationRepo     = new di.NotificationBaseRepository(dataSource);
  const sessionRepo          = new di.SessionRepository(dataSource);
  const studentRepo          = new di.StudentBaseRepository(dataSource);
  const subjectAssistantRepo = new di.SubjectAssistantBaseRepository(dataSource);
  const subjectRepo          = new di.SubjectRepository(dataSource); // monolithic – keep only if needed for other modules? Better to replace.
  const twoFaRepo            = new di.TwoFaBaseRepository(dataSource);
  const sheetVersionRepo     = new di.SheetVersionRepository(dataSource);

  // Split subject repositories (new)
  const subjectBaseRepo       = new di.SubjectBaseRepository(dataSource);
  const subjectEnrollmentRepo = new di.SubjectEnrollmentRepository(dataSource);

  // Split attendance repositories
  const attendanceBaseRepo   = new di.AttendanceBaseRepository(dataSource);
  const attendanceStatsRepo  = new di.AttendanceStatisticsRepository(dataSource);
  const enrollmentChecker    = new di.EnrollmentChecker(dataSource);

  // Split form repositories
  const formBaseRepo         = new di.FormBaseRepository(dataSource);
  const formResponseRepo     = new di.FormResponseRepository(dataSource);
  const formPublicRepo       = new di.FormPublicRepository(dataSource);

  // Split score sheet repositories
  const sheetBaseRepo        = new di.ScoreSheetBaseRepository(dataSource);
  const columnRepo           = new di.ScoreColumnRepository(dataSource);
  const rowRepo              = new di.ScoreRowRepository(dataSource);
  const cellRepo             = new di.ScoreCellRepository(dataSource);
  const studentSheetQueryRepo = new di.StudentSheetQueryRepository(dataSource);
  const enrollmentQueryRepo   = new di.EnrollmentQueryRepository(dataSource);

  // Helpers
  const accessHelper = new di.AccessHelper(subjectAssistantRepo);

  // Auth services
  const twoFaBaseService = new di.TwoFaBaseService(twoFaRepo);
  const tokenService = new di.TokenService(studentRepo, assistantRepo);
  const twoFactorService = new di.TwoFactorService(twoFaBaseService, studentRepo, assistantRepo, emailService);
  const studentAccountService = new di.StudentAccountService(studentRepo);
  const assistantAccountService = new di.AssistantAccountService(assistantRepo);
  const loginService = new di.LoginService(studentRepo, assistantRepo, twoFactorService, tokenService);
  const seedService = new di.AssistantSeedService(assistantRepo);
  const authService = new di.AuthServiceFacade(
    studentAccountService,
    assistantAccountService,
    loginService,
    twoFactorService,
    seedService,
  );

  // Student services
  const studentBaseService = new di.StudentBaseService(studentRepo);
  const studentService = new di.StudentServiceFacade(studentBaseService);

  // Subject services (using split repositories)
  const subjectBaseService = new di.SubjectBaseService(subjectBaseRepo, assistantRepo, subjectAssistantRepo);
  const subjectAssistantService = new di.SubjectAssistantService(subjectAssistantRepo, subjectBaseRepo);
  const subjectEnrollmentService = new di.SubjectEnrollmentService(subjectBaseRepo, subjectEnrollmentRepo, subjectAssistantRepo);
  const subjectService = new di.SubjectServiceFacade(
    subjectBaseService,
    subjectAssistantService,
    subjectEnrollmentService,
  );

  // Attendance services
  const attendanceCoreService = new di.AttendanceCoreService(
    attendanceBaseRepo,
    enrollmentChecker,
    sessionRepo,
    studentRepo,
    subjectRepo, // still uses monolithic? For attendance, subjectRepo is used only for findById etc. Could be replaced with subjectBaseRepo.
    notificationRepo,
  );
  const attendanceStatsService = new di.AttendanceStatisticsService(attendanceStatsRepo);
  const attendanceService = new di.AttendanceServiceFacade(
    attendanceCoreService,
    attendanceStatsService,
  );

  // Form services
  const formBaseService     = new di.FormBaseService(formBaseRepo);
  const formResponseService = new di.FormResponseService(formResponseRepo);
  const formPublicService   = new di.FormPublicService(formPublicRepo);
  const formService = new di.FormServiceFacade(
    formBaseService,
    formResponseService,
    formPublicService,
  );

  // Notification services
  const notificationBaseService = new di.NotificationBaseService(notificationRepo);
  const notificationService = new di.NotificationServiceFacade(notificationBaseService);

  // Score sheet services
  const sheetService          = new di.SheetService(sheetBaseRepo, subjectRepo, assistantRepo, accessHelper);
  const columnService         = new di.ColumnService(columnRepo, sheetBaseRepo, accessHelper);
  const rowService            = new di.RowService(rowRepo, sheetBaseRepo, accessHelper);
  const cellService           = new di.CellService(cellRepo, rowRepo, accessHelper);
  const studentQueryService   = new di.StudentSheetQueryService(studentSheetQueryRepo, sheetBaseRepo, subjectRepo);
  const enrollmentService     = new di.EnrollmentService(sheetBaseRepo, rowRepo, enrollmentQueryRepo, accessHelper);
  const transferService       = new di.TransferService(sheetBaseRepo, cellRepo, rowRepo, accessHelper);
  const scoreSheetService = new di.ScoreSheetServiceFacade(
    sheetService, columnService, rowService, cellService,
    studentQueryService, enrollmentService, transferService,
  );

  // Other services
  const reportService       = new di.ReportBaseService(subjectAssistantRepo, attendanceQueryService);
  const sessionService      = new di.SessionService(sessionRepo, subjectRepo, subjectAssistantRepo);
  const sheetVersionService = new di.ScoresheetVersionService(sheetVersionRepo);

  // Routers
  return {
    auth:         di.createAuthRouter(authService),
    attendance:   di.createAttendanceRouter(attendanceService),
    assistant:    di.createAssistantRouter(assistantRepo),
    form:         di.createFormRouter(formService),
    notification: di.createNotificationRouter(notificationService),
    report:       di.createReportRouter(reportService),
    scoreSheet:   di.createScoreSheetRouter(scoreSheetService),
    session:      di.createSessionRouter(sessionService),
    student:      di.createStudentRouter(studentService),
    subject:      di.createSubjectRouter(subjectService),
    versionHistory: di.createSheetVersionRouter(sheetVersionService),
  };
}