import "reflect-metadata";
import "dotenv/config";
import express from "express";
import cors from "cors";
import { AppDataSource } from "./config/database";
import { errorHandler } from "./middlewares/errorHandler";

// ── Repozitorijumi ─────────────────────────────────────────────────────────────
import {
  AssistantRepository, AttendanceRepository, FormRepository, NotificationRepository, ScoreSheetRepository,
  SessionRepository, StudentRepository, SubjectAssistantRepository, SubjectRepository, TwoFaRepository
} from "./imports/repositories";

// ── Servisi ───────────────────────────────────────────────────────────────────
import {
  AttendanceService, AuthService, FormService, NotificationService, ReportService,
  ScoreSheetService, SessionService, StudentService, SubjectService
} from "./imports/services";

// ── Rute ─────────────────────────────────────────────────────────────────────
import {
  AuthRouter, SessionRouter, AttendanceRouter, StudentRouter, SubjectRouter,
  NotificationRouter, ReportRouter, AssistantRouter, ScoreSheetRouter, FormRouter,
} from "./imports/routes";

// ── Interfejsi ─────────────────────────────────────────────────────────────────────
import {
  IAssistantRepository, IAttendanceRepository, IFormRepository, INotificationRepository, IScoreSheetRepository, ISessionRepository, IStudentRepository, ISubjectAssistantRepository, ISubjectRepository, ITwoFaRepository,
  IAttendanceService, IAuthService, IFormService, INotificationService, IReportService, IScoreSheetService, ISessionService, IStudentService, ISubjectService,
   
} from "./imports/interfaces";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL ?? "*" }));
app.use(express.json());

// ── Kompozicija zavisnosti (Composition Root) ─────────────────────────────────
const assistantRepo: IAssistantRepository = new AssistantRepository(AppDataSource);
const studentRepo: IStudentRepository = new StudentRepository(AppDataSource);
const subjectRepo: ISubjectRepository = new SubjectRepository(AppDataSource);
const sessionRepo: ISessionRepository = new SessionRepository(AppDataSource);
const attendanceRepo: IAttendanceRepository = new AttendanceRepository(AppDataSource);
const notificationRepo: INotificationRepository = new NotificationRepository(AppDataSource);
const subjectAssistantRepo: ISubjectAssistantRepository = new SubjectAssistantRepository(AppDataSource);
const scoreSheetRepo: IScoreSheetRepository = new ScoreSheetRepository(AppDataSource);
const formRepo: IFormRepository = new FormRepository(AppDataSource);
const twoFaRepo: ITwoFaRepository = new TwoFaRepository(AppDataSource);

const authService: IAuthService = new AuthService(studentRepo, assistantRepo, twoFaRepo);
const subjectService: ISubjectService = new SubjectService(subjectRepo, assistantRepo, subjectAssistantRepo);
const sessionService: ISessionService = new SessionService(sessionRepo, subjectRepo, subjectAssistantRepo);
const attendanceService: IAttendanceService = new AttendanceService(attendanceRepo, sessionRepo, studentRepo, subjectRepo, notificationRepo);
const studentService: IStudentService = new StudentService(studentRepo);
const notificationService: INotificationService = new NotificationService(notificationRepo);
const scoreSheetService: IScoreSheetService = new ScoreSheetService(scoreSheetRepo, subjectAssistantRepo, subjectRepo, assistantRepo);
const formService: IFormService = new FormService(formRepo);
const reportService: IReportService = new ReportService(subjectAssistantRepo, AppDataSource);

// ── Registracija ruta ─────────────────────────────────────────────────────────
app.use("/api/auth", new AuthRouter(authService).router);
app.use("/api/sessions", new SessionRouter(sessionService).router);
app.use("/api/attendance", new AttendanceRouter(attendanceService, subjectAssistantRepo).router);
app.use("/api/students", new StudentRouter(studentService).router);
app.use("/api/subjects", new SubjectRouter(subjectService, subjectAssistantRepo, subjectRepo).router);
app.use("/api/notifications", new NotificationRouter(notificationService).router);
app.use("/api/reports", new ReportRouter(reportService).router);
app.use("/api/assistants", new AssistantRouter(assistantRepo).router);
app.use("/api/score-sheets", new ScoreSheetRouter(scoreSheetService).router);
app.use("/api/forms", new FormRouter(formService).router);

app.get("/api/health", (_req, res) => res.json({ status: "ok", ts: new Date().toISOString() }));

app.use(errorHandler);

export { app, AppDataSource };
