import { DataSource } from "typeorm";

// ── Infrastructure (external adapters only) ───────────────────────────────────
import { HttpEmailService } from "../email/HttpEmailService";

// ── Database layer ────────────────────────────────────────────────────────────
import { AttendanceQueryService } from "../../Database/query-services/AttendanceQueryService";
import { AssistantRepository } from "../../Database/repositories/AssistantRepository";
import { AttendanceRepository } from "../../Database/repositories/AttendanceRepository";
import { FormRepository } from "../../Database/repositories/FormRepository";
import { NotificationRepository } from "../../Database/repositories/NotificationRepository";
import { ScoreSheetRepository } from "../../Database/repositories/ScoreSheetRepository";
import { SessionRepository } from "../../Database/repositories/SessionRepository";
import { StudentRepository } from "../../Database/repositories/StudentRepository";
import { SubjectAssistantRepository } from "../../Database/repositories/SubjectAssistantRepository";
import { SubjectRepository } from "../../Database/repositories/SubjectRepository";
import { TwoFaRepository } from "../../Database/repositories/TwoFaRepository";

// ── Application services ──────────────────────────────────────────────────────
import { AuthService } from "../../Application/services/AuthService";
import { AttendanceService } from "../../Application/services/AttendanceService";
import { FormService } from "../../Application/services/FormService";
import { NotificationService } from "../../Application/services/NotificationService";
import { ReportService } from "../../Application/services/ReportService";
import { ScoreSheetService } from "../../Application/services/ScoreSheetService";
import { SessionService } from "../../Application/services/SessionService";
import { StudentService } from "../../Application/services/StudentService";
import { SubjectService } from "../../Application/services/SubjectService";

// ── Presentation router factories ─────────────────────────────────────────────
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
import type { Hono } from "hono";
import { SheetVersionService } from "../../Application/services/SheetVersionService";
import { SheetVersionRepository } from "../../Database/repositories/SheetVersionRepository";
import { createSheetVersionRouter } from "../../Presentation/routes/scoresheetVersionRoutes";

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

  // ── Database: query services (raw SQL aggregations, same DB) ─────────────
  const attendanceQueryService = new AttendanceQueryService(dataSource);

  // ── Database: repositories ────────────────────────────────────────────────
  const assistantRepo        = new AssistantRepository(dataSource);
  const attendanceRepo       = new AttendanceRepository(dataSource);
  const formRepo             = new FormRepository(dataSource);
  const notificationRepo     = new NotificationRepository(dataSource);
  const scoreSheetRepo       = new ScoreSheetRepository(dataSource);
  const sessionRepo          = new SessionRepository(dataSource);
  const studentRepo          = new StudentRepository(dataSource);
  const subjectAssistantRepo = new SubjectAssistantRepository(dataSource);
  const subjectRepo          = new SubjectRepository(dataSource);
  const twoFaRepo            = new TwoFaRepository(dataSource);
  const sheetVersionRepo = new SheetVersionRepository(dataSource);

  // ── Application services ──────────────────────────────────────────────────
  const authService         = new AuthService(studentRepo, assistantRepo, twoFaRepo, emailService);
  const attendanceService   = new AttendanceService(attendanceRepo, sessionRepo, studentRepo, subjectRepo, notificationRepo);
  const formService         = new FormService(formRepo);
  const notificationService = new NotificationService(notificationRepo);
  const reportService       = new ReportService(subjectAssistantRepo, attendanceQueryService);
  const scoreSheetService   = new ScoreSheetService(scoreSheetRepo, subjectAssistantRepo, subjectRepo, assistantRepo);
  const sessionService      = new SessionService(sessionRepo, subjectRepo, subjectAssistantRepo);
  const studentService      = new StudentService(studentRepo);
  const subjectService      = new SubjectService(subjectRepo, assistantRepo, subjectAssistantRepo);
  const sheetVersionService = new SheetVersionService(sheetVersionRepo);

  // ── Routers ───────────────────────────────────────────────────────────────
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
