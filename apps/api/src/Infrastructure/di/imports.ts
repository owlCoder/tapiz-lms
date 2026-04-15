// src/Infrastructure/di/imports.ts

// External libraries
export { DataSource } from "typeorm";
export type { Hono } from "hono";

// Infrastructure external adapters
export { HttpEmailService } from "../email/HttpEmailService";

// Database query services
export { AttendanceQueryService } from "../../Database/repositories/report/AttendanceQueryService";

// Database repositories – existing
export { AssistantRepository } from "../../Database/repositories/assistant/AssistantRepository";
export { NotificationBaseRepository } from "../../Database/repositories/notification/NotificationBaseRepository";
export { SessionRepository } from "../../Database/repositories/SessionRepository";
export { StudentBaseRepository } from "../../Database/repositories/student/StudentBaseRepository";
export { SubjectAssistantBaseRepository } from "../../Database/repositories/subject_assistant/SubjectAssistantBaseRepository";
export { SubjectRepository } from "../../Database/repositories/SubjectRepository";
export { TwoFaBaseRepository } from "../../Database/repositories/twofa/TwoFaBaseRepository";
export { SheetVersionRepository } from "../../Database/repositories/SheetVersionRepository";

// Split attendance repositories
export { AttendanceBaseRepository } from "../../Database/repositories/attendance/AttendanceBaseRepository";
export { AttendanceStatisticsRepository } from "../../Database/repositories/attendance/AttendanceStatisticsRepository";
export { EnrollmentChecker } from "../../Database/repositories/student_subject/EnrollmentChecker";

// Split form repositories
export { FormBaseRepository } from "../../Database/repositories/form/FormBaseRepository";
export { FormResponseRepository } from "../../Database/repositories/form/FormResponseRepository";
export { FormPublicRepository } from "../../Database/repositories/form/FormPublicRepository";

// Split score sheet repositories
export { ScoreSheetBaseRepository } from "../../Database/repositories/scoresheet/ScoreSheetBaseRepository";
export { ScoreColumnRepository } from "../../Database/repositories/scoresheet/ScoreColumnRepository";
export { ScoreRowRepository } from "../../Database/repositories/scoresheet/ScoreRowRepository";
export { ScoreCellRepository } from "../../Database/repositories/scoresheet/ScoreCellRepository";
export { StudentSheetQueryRepository } from "../../Database/repositories/scoresheet/shared/StudentSheetQueryRepository";
export { EnrollmentQueryRepository } from "../../Database/repositories/subject/EnrollmentQueryRepository";

// Split subject repositories (new)
export { SubjectBaseRepository } from "../../Database/repositories/subject/SubjectBaseRepository";
export { SubjectEnrollmentRepository } from "../../Database/repositories/subject/SubjectEnrollmentRepository";

// Application services – existing
export { ReportBaseService } from "../../Application/services/report/ReportBaseService";
export { SessionService } from "../../Application/services/SessionService";
export { ScoresheetVersionService } from "../../Application/services/scoresheet/version/ScoresheetVersionService";

// Split subject services and facade
export { SubjectBaseService } from "../../Application/services/subject/SubjectBaseService";
export { SubjectAssistantService } from "../../Application/services/subject/SubjectAssistantService";
export { SubjectEnrollmentService } from "../../Application/services/subject/SubjectEnrollmentService";
export { SubjectServiceFacade } from "../../Application/facades/SubjectService";

// Split notification services and facade
export { NotificationBaseService } from "../../Application/services/notification/NotificationBaseService";
export { NotificationServiceFacade } from "../../Application/facades/NotificationService";

// Split attendance services
export { AttendanceCoreService } from "../../Application/services/attendance/AttendanceCoreService";
export { AttendanceStatisticsService } from "../../Application/services/attendance/AttendanceStatisticsService";
export { AttendanceServiceFacade } from "../../Application/facades/AttendanceService";

// Split form services and facade
export { FormBaseService } from "../../Application/services/form/FormBaseService";
export { FormResponseService } from "../../Application/services/form/FormResponseService";
export { FormPublicService } from "../../Application/services/form/FormPublicService";
export { FormServiceFacade } from "../../Application/facades/FormService";

// Split score sheet services and facade
export { AccessHelper } from "../../Application/services/scoresheet/access_helper/AccessHelper";
export { SheetService } from "../../Application/services/scoresheet/SheetService";
export { ColumnService } from "../../Application/services/scoresheet/ColumnService";
export { RowService } from "../../Application/services/scoresheet/RowService";
export { CellService } from "../../Application/services/scoresheet/CellService";
export { StudentSheetQueryService } from "../../Application/services/scoresheet/StudentSheetQueryService";
export { EnrollmentService } from "../../Application/services/scoresheet/shared/EnrollmentService";
export { TransferService } from "../../Application/services/scoresheet/transfer/TransferService";
export { ScoreSheetServiceFacade } from "../../Application/facades/ScoreSheetService";

// Auth related services
export { StudentAccountService } from "../../Application/services/auth/account/StudentAccountService";
export { AssistantAccountService } from "../../Application/services/auth/account/AssistantAccountService";
export { TwoFactorService } from "../../Application/services/auth/twofa/TwoFactorService";
export { LoginService } from "../../Application/services/auth/LoginService";
export { TokenService } from "../../Application/services/auth/token/TokenService";
export { AssistantSeedService } from "../../Application/services/auth/seed/AssistantSeedService";
export { TwoFaBaseService } from "../../Application/services/twofa/TwoFaBaseService";
export { AuthServiceFacade } from "../../Application/facades/AuthService";

// Student related services
export { StudentBaseService } from "../../Application/services/student/StudentBaseService";
export { StudentServiceFacade } from "../../Application/facades/StudentService";

// Presentation router factories
export { createAuthRouter } from "../../Presentation/routes/authRoutes";
export { createAttendanceRouter } from "../../Presentation/routes/attendanceRoutes";
export { createAssistantRouter } from "../../Presentation/routes/assistantRoutes";
export { createFormRouter } from "../../Presentation/routes/formRoutes";
export { createNotificationRouter } from "../../Presentation/routes/notificationRoutes";
export { createReportRouter } from "../../Presentation/routes/reportRoutes";
export { createScoreSheetRouter } from "../../Presentation/routes/scoreSheetRoutes";
export { createSessionRouter } from "../../Presentation/routes/sessionRoutes";
export { createStudentRouter } from "../../Presentation/routes/studentRoutes";
export { createSubjectRouter } from "../../Presentation/routes/subjectRoutes";
export { createSheetVersionRouter } from "../../Presentation/routes/scoresheetVersionRoutes";