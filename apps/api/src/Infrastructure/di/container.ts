import { DataSource } from "typeorm";

// Infrastructure external adapters
import { HttpEmailService } from "../email/HttpEmailService";

// Database query services
import { AttendanceQueryService } from "../../Database/repositories/report/AttendanceQueryService";

// Database repositories – existing
import { AssistantRepository } from "../../Database/repositories/assistant/AssistantRepository";
import { NotificationBaseRepository } from "../../Database/repositories/notification/NotificationBaseRepository";
import { SessionRepository } from "../../Database/repositories/SessionRepository";
import { StudentBaseRepository } from "../../Database/repositories/student/StudentBaseRepository";
import { SubjectAssistantBaseRepository } from "../../Database/repositories/subject_assistant/SubjectAssistantBaseRepository";
import { SubjectRepository } from "../../Database/repositories/SubjectRepository";
import { TwoFaBaseRepository } from "../../Database/repositories/twofa/TwoFaBaseRepository";
import { SheetVersionRepository } from "../../Database/repositories/SheetVersionRepository";

// Split attendance repositories
import { AttendanceBaseRepository } from "../../Database/repositories/attendance/AttendanceBaseRepository";
import { AttendanceStatisticsRepository } from "../../Database/repositories/attendance/AttendanceStatisticsRepository";
import { EnrollmentChecker } from "../../Database/repositories/student_subject/EnrollmentChecker";

// Split form repositories
import { FormBaseRepository } from "../../Database/repositories/form/FormBaseRepository";
import { FormResponseRepository } from "../../Database/repositories/form/FormResponseRepository";
import { FormPublicRepository } from "../../Database/repositories/form/FormPublicRepository";

// Split score sheet repositories
import { ScoreSheetBaseRepository } from "../../Database/repositories/scoresheet/ScoreSheetBaseRepository";
import { ScoreColumnRepository } from "../../Database/repositories/scoresheet/ScoreColumnRepository";
import { ScoreRowRepository } from "../../Database/repositories/scoresheet/ScoreRowRepository";
import { ScoreCellRepository } from "../../Database/repositories/scoresheet/ScoreCellRepository";
import { StudentSheetQueryRepository } from "../../Database/repositories/scoresheet/shared/StudentSheetQueryRepository";
import { EnrollmentQueryRepository } from "../../Database/repositories/subject/EnrollmentQueryRepository";

// Application services – existing
import { ReportBaseService } from "../../Application/services/ReportService";
import { SessionService } from "../../Application/services/SessionService";
import { SubjectService } from "../../Application/services/SubjectService";
import { ScoresheetVersionService } from "../../Application/services/scoresheet/version/ScoresheetVersionService";

// Split notification services and facade
import { NotificationBaseService } from "../../Application/services/notification/NotificationBaseService";
import { NotificationServiceFacade } from "../../Application/facades/NotificationService";

// Split attendance services
import { AttendanceCoreService } from "../../Application/services/attendance/AttendanceCoreService";
import { AttendanceStatisticsService } from "../../Application/services/attendance/AttendanceStatisticsService";
import { AttendanceServiceFacade } from "../../Application/facades/AttendanceService";

// Split form services and facade
import { FormBaseService } from "../../Application/services/form/FormBaseService";
import { FormResponseService } from "../../Application/services/form/FormResponseService";
import { FormPublicService } from "../../Application/services/form/FormPublicService";
import { FormServiceFacade } from "../../Application/facades/FormService";

// Split score sheet services and facade
import { AccessHelper } from "../../Application/services/scoresheet/access_helper/AccessHelper";
import { SheetService } from "../../Application/services/scoresheet/SheetService";
import { ColumnService } from "../../Application/services/scoresheet/ColumnService";
import { RowService } from "../../Application/services/scoresheet/RowService";
import { CellService } from "../../Application/services/scoresheet/CellService";
import { StudentSheetQueryService } from "../../Application/services/scoresheet/StudentSheetQueryService";
import { EnrollmentService } from "../../Application/services/scoresheet/shared/EnrollmentService";
import { TransferService } from "../../Application/services/scoresheet/transfer/TransferService";
import { ScoreSheetServiceFacade } from "../../Application/facades/ScoreSheetService";

// Auth related services
import { StudentAccountService } from "../../Application/services/auth/account/StudentAccountService";
import { AssistantAccountService } from "../../Application/services/auth/account/AssistantAccountService";
import { TwoFactorService } from "../../Application/services/auth/twofa/TwoFactorService";
import { LoginService } from "../../Application/services/auth/LoginService";
import { TokenService } from "../../Application/services/auth/token/TokenService";
import { AssistantSeedService } from "../../Application/services/auth/seed/AssistantSeedService";
import { TwoFaBaseService } from "../../Application/services/twofa/TwoFaBaseService";
import { AuthServiceFacade } from "../../Application/facades/AuthService";

// Student related services
import { StudentBaseService } from "../../Application/services/student/StudentBaseService";
import { StudentServiceFacade } from "../../Application/facades/StudentService";

// Presentation router factories
import { createAuthRouter } from "../../Presentation/routes/authRoutes";
import { createAttendanceRouter } from "../../Presentation/routes/attendanceRoutes";
import { createAssistantRouter } from "../../Presentation/routes/assistantRoutes";
import { createFormRouter } from "../../Presentation/routes/formRoutes";
import { createNotificationRouter } from "../../Presentation/routes/notificationRoutes";
import { createReportRouter } from "../../Presentation/routes/reportRoutes";
import { createScoreSheetRouter } from "../../Presentation/routes/scoreSheetRoutes";
import { createSessionRouter } from "../../Presentation/routes/sessionRoutes";
import { createStudentRouter } from "../../Presentation/routes/studentRoutes";
import { createSubjectRouter } from "../../Presentation/routes/subjectRoutes";
import { createSheetVersionRouter } from "../../Presentation/routes/scoresheetVersionRoutes";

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
  const emailService = new HttpEmailService();

  // Database query services
  const attendanceQueryService = new AttendanceQueryService(dataSource);

  // Database repositories – existing
  const assistantRepo        = new AssistantRepository(dataSource);
  const notificationRepo     = new NotificationBaseRepository(dataSource);
  const sessionRepo          = new SessionRepository(dataSource);
  const studentRepo          = new StudentBaseRepository(dataSource);
  const subjectAssistantRepo = new SubjectAssistantBaseRepository(dataSource);
  const subjectRepo          = new SubjectRepository(dataSource);
  const twoFaRepo            = new TwoFaBaseRepository(dataSource);
  const sheetVersionRepo     = new SheetVersionRepository(dataSource);

  // Split attendance repositories
  const attendanceBaseRepo   = new AttendanceBaseRepository(dataSource);
  const attendanceStatsRepo  = new AttendanceStatisticsRepository(dataSource);
  const enrollmentChecker    = new EnrollmentChecker(dataSource);

  // Split form repositories
  const formBaseRepo         = new FormBaseRepository(dataSource);
  const formResponseRepo     = new FormResponseRepository(dataSource);
  const formPublicRepo       = new FormPublicRepository(dataSource);

  // Split score sheet repositories
  const sheetBaseRepo        = new ScoreSheetBaseRepository(dataSource);
  const columnRepo           = new ScoreColumnRepository(dataSource);
  const rowRepo              = new ScoreRowRepository(dataSource);
  const cellRepo             = new ScoreCellRepository(dataSource);
  const studentSheetQueryRepo = new StudentSheetQueryRepository(dataSource);
  const enrollmentQueryRepo   = new EnrollmentQueryRepository(dataSource);

  // Helpers
  const accessHelper = new AccessHelper(subjectAssistantRepo);

  // ─── Auth services (split) ────────────────────────────────────────────────
  const twoFaBaseService = new TwoFaBaseService(twoFaRepo);
  const tokenService = new TokenService(studentRepo, assistantRepo);
  const twoFactorService = new TwoFactorService(twoFaBaseService, studentRepo, assistantRepo, emailService);
  const studentAccountService = new StudentAccountService(studentRepo);
  const assistantAccountService = new AssistantAccountService(assistantRepo);
  const loginService = new LoginService(studentRepo, assistantRepo, twoFactorService, tokenService);
  const seedService = new AssistantSeedService(assistantRepo);

  const authService = new AuthServiceFacade(
    studentAccountService,
    assistantAccountService,
    loginService,
    twoFactorService,
    seedService,
  );

  // ─── Student services (split) ────────────────────────────────────────────
  const studentBaseService = new StudentBaseService(studentRepo);
  const studentService = new StudentServiceFacade(studentBaseService);

  // ─── Attendance services (split) ─────────────────────────────────────────
  const attendanceCoreService = new AttendanceCoreService(
    attendanceBaseRepo,
    enrollmentChecker,
    sessionRepo,
    studentRepo,
    subjectRepo,
    notificationRepo,
  );
  const attendanceStatsService = new AttendanceStatisticsService(attendanceStatsRepo);
  const attendanceService = new AttendanceServiceFacade(
    attendanceCoreService,
    attendanceStatsService,
  );

  // ─── Form services (split) ───────────────────────────────────────────────
  const formBaseService     = new FormBaseService(formBaseRepo);
  const formResponseService = new FormResponseService(formResponseRepo);
  const formPublicService   = new FormPublicService(formPublicRepo);
  const formService = new FormServiceFacade(
    formBaseService,
    formResponseService,
    formPublicService,
  );

  // ─── Notification services (split) ───────────────────────────────────────
  const notificationBaseService = new NotificationBaseService(notificationRepo);
  const notificationService = new NotificationServiceFacade(notificationBaseService);

  // ─── Score sheet services (split) ────────────────────────────────────────
  const sheetService          = new SheetService(sheetBaseRepo, subjectRepo, assistantRepo, accessHelper);
  const columnService         = new ColumnService(columnRepo, sheetBaseRepo, accessHelper);
  const rowService            = new RowService(rowRepo, sheetBaseRepo, accessHelper);
  const cellService           = new CellService(cellRepo, rowRepo, accessHelper);
  const studentQueryService   = new StudentSheetQueryService(studentSheetQueryRepo, sheetBaseRepo, subjectRepo);
  const enrollmentService     = new EnrollmentService(sheetBaseRepo, rowRepo, enrollmentQueryRepo, accessHelper);
  const transferService       = new TransferService(sheetBaseRepo, cellRepo, rowRepo, accessHelper);
  const scoreSheetService = new ScoreSheetServiceFacade(
    sheetService, columnService, rowService, cellService,
    studentQueryService, enrollmentService, transferService,
  );

  // Other application services (unchanged)
  const reportService       = new ReportBaseService(subjectAssistantRepo, attendanceQueryService);
  const sessionService      = new SessionService(sessionRepo, subjectRepo, subjectAssistantRepo);
  const subjectService      = new SubjectService(subjectRepo, assistantRepo, subjectAssistantRepo);
  const sheetVersionService = new ScoresheetVersionService(sheetVersionRepo);

  // Routers
  return {
    auth:         createAuthRouter(authService),
    attendance:   createAttendanceRouter(attendanceService),
    assistant:    createAssistantRouter(assistantRepo),
    form:         createFormRouter(formService),
    notification: createNotificationRouter(notificationService),
    report:       createReportRouter(reportService),
    scoreSheet:   createScoreSheetRouter(scoreSheetService),
    session:      createSessionRouter(sessionService),
    student:      createStudentRouter(studentService),
    subject:      createSubjectRouter(subjectService),
    versionHistory: createSheetVersionRouter(sheetVersionService),
  };
}