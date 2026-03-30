import "reflect-metadata";
import "dotenv/config";
import express from "express";
import cors from "cors";
import { AppDataSource } from "./config/database";
import { errorHandler } from "./middlewares/errorHandler";

// ── Repozitorijumi ─────────────────────────────────────────────────────────────
import { AssistantRepository } from "./Database/repositories/AssistantRepository";
import { StudentRepository } from "./Database/repositories/StudentRepository";
import { SubjectRepository } from "./Database/repositories/SubjectRepository";
import { SessionRepository } from "./Database/repositories/SessionRepository";
import { AttendanceRepository } from "./Database/repositories/AttendanceRepository";
import { NotificationRepository } from "./Database/repositories/NotificationRepository";
import { SubjectAssistantRepository } from "./Database/repositories/SubjectAssistantRepository";
import { ScoreSheetRepository } from "./Database/repositories/ScoreSheetRepository";
import { FormRepository } from "./Database/repositories/FormRepository";
import { TwoFaRepository } from "./Database/repositories/TwoFaRepository";

// ── Servisi ───────────────────────────────────────────────────────────────────
import { AuthService } from "./services/AuthService";
import { SubjectService } from "./services/SubjectService";
import { SessionService } from "./services/SessionService";
import { AttendanceService } from "./services/AttendanceService";
import { StudentService } from "./services/StudentService";
import { NotificationService } from "./services/NotificationService";
import { ScoreSheetService } from "./services/ScoreSheetService";
import { FormService } from "./services/FormService";
import { ReportService } from "./services/ReportService";

// ── Rute ─────────────────────────────────────────────────────────────────────
import {
  AuthRouter, SessionRouter, AttendanceRouter, StudentRouter, SubjectRouter,
  NotificationRouter, ReportRouter, AssistantRouter, ScoreSheetRouter, FormRouter,
} from "./routes";

import { IAssistantRepository } from "./Domain/repositories/IAssistantRepository";
import { IStudentRepository } from "./Domain/repositories/IStudentRepository";
import { ISubjectRepository } from "./Domain/repositories/ISubjectRepository";
import { ISessionRepository } from "./Domain/repositories/ISessionRepository";
import { IAttendanceRepository } from "./Domain/repositories/IAttendanceRepository";
import { INotificationRepository } from "./Domain/repositories/INotificationRepository";
import { ISubjectAssistantRepository } from "./Domain/repositories/ISubjectAssistantRepository";
import { IScoreSheetRepository } from "./Domain/repositories/IScoreSheetRepository";
import { IFormRepository } from "./Domain/repositories/IFormRepository";
import { ITwoFaRepository } from "./Domain/repositories/ITwoFaRepository";
import { IAuthService } from "./Domain/services/IAuthService";
import { ISubjectService } from "./Domain/services/ISubjectService";
import { ISessionService } from "./Domain/services/ISessionService";
import { IAttendanceService } from "./Domain/services/IAttendanceService";
import { IStudentService } from "./Domain/services/IStudentService";
import { INotificationService } from "./Domain/services/INotificationService";
import { IScoreSheetService } from "./Domain/services/IScoreSheetService";
import { IFormService } from "./Domain/services/IFormService";
import { IReportService } from "./Domain/services/IReportService";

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
