// External libraries
export type { Hono } from "hono";

// ── Infrastructure: external adapters ───────────────────────────────────────
export { HttpEmailService } from "../email/HttpEmailService";

// ── Infrastructure: storage ──────────────────────────────────────────────────
export { HttpFileStorageService }              from "../storage/HttpFileStorageService";

// ── Infrastructure: repositories ────────────────────────────────────────────
export { AttendanceQueryService }          from "../../Infrastructure/repositories/report/AttendanceQueryService";
export { AssistantRepository }             from "../../Infrastructure/repositories/assistant/AssistantRepository";
export { NotificationBaseRepository }      from "../../Infrastructure/repositories/notification/NotificationBaseRepository";
export { SessionBaseRepository as SessionRepository } from "../../Infrastructure/repositories/session/SessionBaseRepository";
export { StudentBaseRepository }           from "../../Infrastructure/repositories/student/StudentBaseRepository";
export { SubjectAssistantBaseRepository }  from "../../Infrastructure/repositories/subject/SubjectAssistantBaseRepository";
export { SheetVersionBaseRepository }      from "../../Infrastructure/repositories/SheetVersionBaseRepository";
export { AttendanceBaseRepository }        from "../../Infrastructure/repositories/attendance/AttendanceBaseRepository";
export { AttendanceStatisticsRepository }  from "../../Infrastructure/repositories/attendance/AttendanceStatisticsRepository";
export { EnrollmentChecker }               from "../../Infrastructure/repositories/student_subject/EnrollmentChecker";
export { FormBaseRepository }              from "../../Infrastructure/repositories/form/FormBaseRepository";
export { FormResponseRepository }          from "../../Infrastructure/repositories/form/FormResponseRepository";
export { FormPublicRepository }            from "../../Infrastructure/repositories/form/FormPublicRepository";
export { ScoreSheetBaseRepository }        from "../../Infrastructure/repositories/scoresheet/ScoreSheetBaseRepository";
export { ScoreColumnRepository }           from "../../Infrastructure/repositories/scoresheet/ScoreColumnRepository";
export { ScoreRowRepository }              from "../../Infrastructure/repositories/scoresheet/ScoreRowRepository";
export { ScoreCellRepository }             from "../../Infrastructure/repositories/scoresheet/ScoreCellRepository";
export { StudentSheetQueryRepository }     from "../../Infrastructure/repositories/scoresheet/shared/StudentSheetQueryRepository";
export { EnrollmentQueryRepository }       from "../../Infrastructure/repositories/subject/EnrollmentQueryRepository";
export { SubjectBaseRepository }           from "../../Infrastructure/repositories/subject/SubjectBaseRepository";
export { SubjectEnrollmentRepository }     from "../../Infrastructure/repositories/subject/SubjectEnrollmentRepository";

// ── Application: auth ────────────────────────────────────────────────────────
export { StudentAccountService }    from "../../Application/services/auth/account/StudentAccountService";
export { AssistantAccountService }  from "../../Application/services/auth/account/AssistantAccountService";
export { TwoFactorService }         from "../../Application/services/auth/twofa/TwoFactorService";
export { LoginService }             from "../../Application/services/auth/LoginService";
export { TokenService }             from "../../Application/services/auth/token/TokenService";
export { AssistantSeedService }     from "../../Application/services/auth/seed/AssistantSeedService";
export { AuthServiceFacade }        from "../../Application/facades/AuthService";

// ── Application: assistant ───────────────────────────────────────────────────
export { AssistantBaseService }     from "../../Application/services/assistant/AssistantBaseService";
export { AssistantServiceFacade }   from "../../Application/facades/AssistantService";

// ── Application: student ─────────────────────────────────────────────────────
export { StudentBaseService }       from "../../Application/services/student/StudentBaseService";
export { StudentServiceFacade }     from "../../Application/facades/StudentService";

// ── Application: subject ─────────────────────────────────────────────────────
export { SubjectBaseService }           from "../../Application/services/subject/SubjectBaseService";
export { SubjectAssistantService }      from "../../Application/services/subject/SubjectAssistantService";
export { SubjectEnrollmentService }     from "../../Application/services/subject/SubjectEnrollmentService";
export { SubjectServiceFacade }         from "../../Application/facades/SubjectService";

// ── Application: notification ────────────────────────────────────────────────
export { NotificationBaseService }      from "../../Application/services/notification/NotificationBaseService";
export { NotificationServiceFacade }    from "../../Application/facades/NotificationService";

// ── Application: attendance ──────────────────────────────────────────────────
export { AttendanceBaseService }        from "../../Application/services/attendance/AttendanceCoreService";
export { AttendanceStatisticsService }  from "../../Application/services/attendance/AttendanceStatisticsService";
export { AttendanceServiceFacade }      from "../../Application/facades/AttendanceService";

// ── Application: form ────────────────────────────────────────────────────────
export { FormBaseService }              from "../../Application/services/form/FormBaseService";
export { FormResponseService }          from "../../Application/services/form/FormResponseService";
export { FormPublicService }            from "../../Application/services/form/FormPublicService";
export { FormServiceFacade }            from "../../Application/facades/FormService";

// ── Application: score sheet ─────────────────────────────────────────────────
export { AccessHelper }                 from "../../Application/services/scoresheet/access_helper/AccessHelper";
export { SheetService }                 from "../../Application/services/scoresheet/SheetService";
export { ColumnService }                from "../../Application/services/scoresheet/ColumnService";
export { RowService }                   from "../../Application/services/scoresheet/RowService";
export { CellService }                  from "../../Application/services/scoresheet/CellService";
export { StudentSheetQueryService }     from "../../Application/services/scoresheet/StudentSheetQueryService";
export { EnrollmentService }            from "../../Application/services/scoresheet/shared/EnrollmentService";
export { TransferService }              from "../../Application/services/scoresheet/transfer/TransferService";
export { ScoreSheetServiceFacade }      from "../../Application/facades/ScoreSheetService";

// ── Infrastructure: post repositories ───────────────────────────────────────
export { PostRepository }                     from "../repositories/post/PostRepository";
export { PostAttachmentRepository }           from "../repositories/post/PostAttachmentRepository";

// ── Application: post ────────────────────────────────────────────────────────
export { PostBaseService }                    from "../../Application/services/post/PostBaseService";
export { PostAttachmentService }              from "../../Application/services/post/PostAttachmentService";
export { PostServiceFacade }                  from "../../Application/facades/PostService";

// ── Infrastructure: material repositories ───────────────────────────────────
export { MaterialRepository }                 from "../repositories/material/MaterialRepository";
export { MaterialAttachmentRepository }       from "../repositories/material/MaterialAttachmentRepository";

// ── Application: material ────────────────────────────────────────────────────
export { MaterialBaseService }                from "../../Application/services/material/MaterialBaseService";
export { MaterialAttachmentService }          from "../../Application/services/material/MaterialAttachmentService";
export { MaterialServiceFacade }              from "../../Application/facades/MaterialService";

// ── Infrastructure: knowledge repositories ───────────────────────────────────
export { QuestionBankRepository }             from "../repositories/knowledge/QuestionBankRepository";
export { QuizRepository }                     from "../repositories/knowledge/QuizRepository";
export { PracticalActivityRepository }        from "../repositories/knowledge/PracticalActivityRepository";

// ── Application: knowledge ───────────────────────────────────────────────────
export { QuizBaseService }                    from "../../Application/services/knowledge/QuizBaseService";
export { PracticalActivityBaseService }       from "../../Application/services/knowledge/PracticalActivityBaseService";
export { QuizFacade }                         from "../../Application/facades/QuizFacade";
export { PracticalActivityFacade }            from "../../Application/facades/PracticalActivityFacade";

// ── Application: maintenance ─────────────────────────────────────────────────
export { MaintenanceService }           from "../../Application/services/maintenance/MaintenanceService";

// ── Application: other ───────────────────────────────────────────────────────
export { ReportBaseService }            from "../../Application/services/report/ReportBaseService";
export { SessionBaseService as SessionService } from "../../Application/services/session/SessionBaseService";
export { ScoresheetVersionBaseService } from "../../Application/services/scoresheet/version/ScoresheetVersionBaseService";

// ── Infrastructure: super admin / faculty manager repositories ────────────────
export { SuperAdminRepository }               from "../repositories/SuperAdminRepository";
export { FacultyManagerRepository }           from "../repositories/FacultyManagerRepository";

// ── Application: admin ────────────────────────────────────────────────────────
export { AdminService }                       from "../../Application/services/admin/AdminService";

// ── Application: faculty manager service ─────────────────────────────────────
export { FacultyManagerService }              from "../../Application/services/facultyManager/FacultyManagerService";

// ── Infrastructure: institution repositories ─────────────────────────────────
export { UniversityRepository }               from "../repositories/institution/UniversityRepository";
export { FacultyRepository }                  from "../repositories/institution/FacultyRepository";
export { DepartmentRepository }               from "../repositories/institution/DepartmentRepository";
export { ChairRepository }                    from "../repositories/institution/ChairRepository";

// ── Application: institution ──────────────────────────────────────────────────
export { InstitutionService }                 from "../../Application/services/institution/InstitutionService";

// ── Application: plan ─────────────────────────────────────────────────────────
export { PlanService }                        from "../../Application/services/plan/PlanService";

// ── Presentation: router factories ───────────────────────────────────────────
export { createAuthRouter }             from "../../Presentation/routes/authRoutes";
export { createAttendanceRouter }       from "../../Presentation/routes/attendanceRoutes";
export { createAssistantRouter }        from "../../Presentation/routes/assistantRoutes";
export { createFormRouter }             from "../../Presentation/routes/formRoutes";
export { createNotificationRouter }     from "../../Presentation/routes/notificationRoutes";
export { createReportRouter }           from "../../Presentation/routes/reportRoutes";
export { createScoreSheetRouter }       from "../../Presentation/routes/scoreSheetRoutes";
export { createSessionRouter }          from "../../Presentation/routes/sessionRoutes";
export { createStudentRouter }          from "../../Presentation/routes/studentRoutes";
export { createSubjectRouter }          from "../../Presentation/routes/subjectRoutes";
export { createSheetVersionRouter }     from "../../Presentation/routes/scoresheetVersionRoutes";
export { createHealthRouter }           from "../../Presentation/routes/healthRoutes";
export { createMaintenanceRouter }      from "../../Presentation/routes/maintenanceRoutes";
export { createPostRouter }             from "../../Presentation/routes/postRoutes";
export { createMaterialRouter }         from "../../Presentation/routes/materialRoutes";
export { createKnowledgeRouter }        from "../../Presentation/routes/knowledgeRoutes";
export { createInstitutionRouter }      from "../../Presentation/routes/institutionRoutes";
export { createAdminRouter }            from "../../Presentation/routes/adminRoutes";
export { createFacultyManagerRouter }   from "../../Presentation/routes/facultyManagerRoutes";