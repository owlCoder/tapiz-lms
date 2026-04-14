import { DataSource } from "typeorm";

// ── Infrastructure (external adapters) ───────────────────────────────────
import { HttpEmailService } from "../email/HttpEmailService";

// ── Database layer (existing + new split repositories) ───────────────────
import { AttendanceQueryService } from "../../Database/query-services/AttendanceQueryService";
import { AssistantRepository } from "../../Database/repositories/AssistantRepository";
import { AttendanceRepository } from "../../Database/repositories/AttendanceRepository";
import { FormRepository } from "../../Database/repositories/FormRepository";
import { NotificationRepository } from "../../Database/repositories/NotificationRepository";
import { SessionRepository } from "../../Database/repositories/SessionRepository";
import { StudentRepository } from "../../Database/repositories/StudentRepository";
import { SubjectAssistantRepository } from "../../Database/repositories/SubjectAssistantRepository";
import { SubjectRepository } from "../../Database/repositories/SubjectRepository";
import { TwoFaRepository } from "../../Database/repositories/TwoFaRepository";
import { SheetVersionRepository } from "../../Database/repositories/SheetVersionRepository";

// NEW split repositories for score sheet
import { ScoreSheetBaseRepository } from "../../Database/repositories/scoresheet/ScoreSheetBaseRepository";
import { ScoreColumnRepository } from "../../Database/repositories/scoresheet/ScoreColumnRepository";
import { ScoreRowRepository } from "../../Database/repositories/scoresheet/ScoreRowRepository";
import { ScoreCellRepository } from "../../Database/repositories/scoresheet/ScoreCellRepository";
import { StudentSheetQueryRepository } from "../../Database/repositories/scoresheet/shared/StudentSheetQueryRepository";
import { EnrollmentQueryRepository } from "../../Database/repositories/subject/EnrollmentQueryRepository";

// ── Application services (old and new) ────────────────────────────────────
import { AuthService } from "../../Application/services/AuthService";
import { AttendanceService } from "../../Application/services/AttendanceService";
import { FormService } from "../../Application/services/FormService";
import { NotificationService } from "../../Application/services/NotificationService";
import { ReportService } from "../../Application/services/ReportService";
import { SessionService } from "../../Application/services/SessionService";
import { StudentService } from "../../Application/services/StudentService";
import { SubjectService } from "../../Application/services/SubjectService";
import { SheetVersionService } from "../../Application/services/SheetVersionService";

// New split services and facade
import { AccessHelper } from "../../Application/services/scoresheet/access_helper/AccessHelper";
import { SheetService } from "../../Application/services/scoresheet/SheetService";
import { ColumnService } from "../../Application/services/scoresheet/ColumnService";
import { RowService } from "../../Application/services/scoresheet/RowService";
import { CellService } from "../../Application/services/scoresheet/CellService";
import { StudentSheetQueryService } from "../../Application/services/scoresheet/StudentSheetQueryService";
import { EnrollmentService } from "../../Application/services/scoresheet/shared/EnrollmentService";
import { TransferService } from "../../Application/services/scoresheet/transfer/TransferService";
import { ScoreSheetServiceFacade } from "../../Application/services/facades/ScoreSheetServiceFacade";

// ── Presentation router factories ─────────────────────────────────────────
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
  // ── Infrastructure (external services) ───────────────────────────────────
  const emailService = new HttpEmailService();

  // ── Database: query services ─────────────────────────────────────────────
  const attendanceQueryService = new AttendanceQueryService(dataSource);

  // ── Database: repositories (existing) ────────────────────────────────────
  const assistantRepo        = new AssistantRepository(dataSource);
  const attendanceRepo       = new AttendanceRepository(dataSource);
  const formRepo             = new FormRepository(dataSource);
  const notificationRepo     = new NotificationRepository(dataSource);
  // const scoreSheetRepo       = new ScoreSheetRepository(dataSource); // not used anymore
  const sessionRepo          = new SessionRepository(dataSource);
  const studentRepo          = new StudentRepository(dataSource);
  const subjectAssistantRepo = new SubjectAssistantRepository(dataSource);
  const subjectRepo          = new SubjectRepository(dataSource);
  const twoFaRepo            = new TwoFaRepository(dataSource);
  const sheetVersionRepo     = new SheetVersionRepository(dataSource);

  // ── NEW split repositories for score sheet ───────────────────────────────
  const sheetBaseRepo        = new ScoreSheetBaseRepository(dataSource);
  const columnRepo           = new ScoreColumnRepository(dataSource);
  const rowRepo              = new ScoreRowRepository(dataSource);
  const cellRepo             = new ScoreCellRepository(dataSource);
  const studentSheetQueryRepo = new StudentSheetQueryRepository(dataSource);
  const enrollmentQueryRepo   = new EnrollmentQueryRepository(dataSource);

  // ── Helpers ──────────────────────────────────────────────────────────────
  const accessHelper = new AccessHelper(subjectAssistantRepo);

  // ── New split services (each implements its own interface) ───────────────
  const sheetService          = new SheetService(sheetBaseRepo, subjectRepo, assistantRepo, accessHelper);
  const columnService         = new ColumnService(columnRepo, sheetBaseRepo, accessHelper);
  const rowService            = new RowService(rowRepo, sheetBaseRepo, accessHelper);
  const cellService           = new CellService(cellRepo, rowRepo, accessHelper);
  const studentQueryService   = new StudentSheetQueryService(studentSheetQueryRepo, sheetBaseRepo, subjectRepo);
  const enrollmentService     = new EnrollmentService(sheetBaseRepo, rowRepo, enrollmentQueryRepo, accessHelper);
  const transferService       = new TransferService(sheetBaseRepo, cellRepo, rowRepo, accessHelper);

  // ── Facade that implements the original IScoreSheetService ───────────────
  const scoreSheetService = new ScoreSheetServiceFacade(
    sheetService, columnService, rowService, cellService,
    studentQueryService, enrollmentService, transferService,
  );

  // ── Other application services (unchanged) ───────────────────────────────
  const authService         = new AuthService(studentRepo, assistantRepo, twoFaRepo, emailService);
  const attendanceService   = new AttendanceService(attendanceRepo, sessionRepo, studentRepo, subjectRepo, notificationRepo);
  const formService         = new FormService(formRepo);
  const notificationService = new NotificationService(notificationRepo);
  const reportService       = new ReportService(subjectAssistantRepo, attendanceQueryService);
  const sessionService      = new SessionService(sessionRepo, subjectRepo, subjectAssistantRepo);
  const studentService      = new StudentService(studentRepo);
  const subjectService      = new SubjectService(subjectRepo, assistantRepo, subjectAssistantRepo);
  const sheetVersionService = new SheetVersionService(sheetVersionRepo);

  // ── Routers (using the new scoreSheetService) ────────────────────────────
  return {
    auth:         createAuthRouter(authService),
    attendance:   createAttendanceRouter(attendanceService),
    assistant:    createAssistantRouter(assistantRepo),
    form:         createFormRouter(formService),
    notification: createNotificationRouter(notificationService),
    report:       createReportRouter(reportService),
    scoreSheet:   createScoreSheetRouter(scoreSheetService),   // <-- now uses facade
    session:      createSessionRouter(sessionService),
    student:      createStudentRouter(studentService),
    subject:      createSubjectRouter(subjectService),
    versionHistory: createSheetVersionRouter(sheetVersionService),
  };
}