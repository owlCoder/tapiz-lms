// ── Infrastructure: external adapters ───────────────────────────────────────
export { HttpEmailService }              from "../email/HttpEmailService";
export { HttpFileStorageService }        from "../storage/HttpFileStorageService";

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
export { PostRepository }                  from "../repositories/post/PostRepository";
export { PostAttachmentRepository }        from "../repositories/post/PostAttachmentRepository";
export { MaterialRepository }              from "../repositories/material/MaterialRepository";
export { MaterialAttachmentRepository }    from "../repositories/material/MaterialAttachmentRepository";
export { QuestionBankRepository }          from "../repositories/knowledge/QuestionBankRepository";
export { QuizRepository }                  from "../repositories/knowledge/QuizRepository";
export { PracticalActivityRepository }     from "../repositories/knowledge/PracticalActivityRepository";
export { SuperAdminRepository }            from "../repositories/SuperAdminRepository";
export { FacultyManagerRepository }        from "../repositories/FacultyManagerRepository";
export { UniversityRepository }            from "../repositories/institution/UniversityRepository";
export { FacultyRepository }               from "../repositories/institution/FacultyRepository";
export { DepartmentRepository }            from "../repositories/institution/DepartmentRepository";
export { ChairRepository }                 from "../repositories/institution/ChairRepository";

// ── Application: auth ────────────────────────────────────────────────────────
export { StudentAccountService }    from "../../Application/services/auth/account/StudentAccountService";
export { AssistantAccountService }  from "../../Application/services/auth/account/AssistantAccountService";
export { TwoFactorService }         from "../../Application/services/auth/twofa/TwoFactorService";
export { LoginService }             from "../../Application/services/auth/LoginService";
export { TokenService }             from "../../Application/services/auth/token/TokenService";
export { AdminAuthService }         from "../../Application/services/auth/AdminAuthService";
export { AuthService }              from "../../Application/services/auth/AuthService";

// ── Application: assistant / student ─────────────────────────────────────────
export { AssistantBaseService }     from "../../Application/services/assistant/AssistantBaseService";
export { StudentBaseService }       from "../../Application/services/student/StudentBaseService";

// ── Application: subject ─────────────────────────────────────────────────────
export { SubjectBaseService }           from "../../Application/services/subject/SubjectBaseService";
export { SubjectAssistantService }      from "../../Application/services/subject/SubjectAssistantService";
export { SubjectEnrollmentService }     from "../../Application/services/subject/SubjectEnrollmentService";
export { SubjectService }               from "../../Application/services/subject/SubjectService";

// ── Application: notification ────────────────────────────────────────────────
export { NotificationBaseService }      from "../../Application/services/notification/NotificationBaseService";

// ── Application: attendance ──────────────────────────────────────────────────
export { AttendanceBaseService }        from "../../Application/services/attendance/AttendanceCoreService";
export { AttendanceStatisticsService }  from "../../Application/services/attendance/AttendanceStatisticsService";
export { AttendanceService }            from "../../Application/services/attendance/AttendanceService";

// ── Application: form ────────────────────────────────────────────────────────
export { FormBaseService }              from "../../Application/services/form/FormBaseService";
export { FormResponseService }          from "../../Application/services/form/FormResponseService";
export { FormPublicService }            from "../../Application/services/form/FormPublicService";
export { FormService }                  from "../../Application/services/form/FormService";

// ── Application: score sheet ─────────────────────────────────────────────────
export { AccessHelper }                 from "../../Application/services/scoresheet/access_helper/AccessHelper";
export { SheetService }                 from "../../Application/services/scoresheet/SheetService";
export { ColumnService }                from "../../Application/services/scoresheet/ColumnService";
export { RowService }                   from "../../Application/services/scoresheet/RowService";
export { CellService }                  from "../../Application/services/scoresheet/CellService";
export { StudentSheetQueryService }     from "../../Application/services/scoresheet/StudentSheetQueryService";
export { EnrollmentService }            from "../../Application/services/scoresheet/shared/EnrollmentService";
export { TransferService }              from "../../Application/services/scoresheet/transfer/TransferService";
export { ScoreSheetService }            from "../../Application/services/scoresheet/ScoreSheetService";

// ── Application: post ────────────────────────────────────────────────────────
export { PostBaseService }              from "../../Application/services/post/PostBaseService";
export { PostAttachmentService }        from "../../Application/services/post/PostAttachmentService";
export { PostService }                  from "../../Application/services/post/PostService";

// ── Application: material ────────────────────────────────────────────────────
export { MaterialBaseService }          from "../../Application/services/material/MaterialBaseService";
export { MaterialAttachmentService }    from "../../Application/services/material/MaterialAttachmentService";
export { MaterialService }              from "../../Application/services/material/MaterialService";

// ── Application: knowledge ───────────────────────────────────────────────────
export { QuizBaseService }              from "../../Application/services/knowledge/QuizBaseService";
export { PracticalActivityBaseService } from "../../Application/services/knowledge/PracticalActivityBaseService";

// ── Application: other ───────────────────────────────────────────────────────
export { MaintenanceService }           from "../../Application/services/maintenance/MaintenanceService";
export { ReportBaseService }            from "../../Application/services/report/ReportBaseService";
export { SessionBaseService as SessionService } from "../../Application/services/session/SessionBaseService";
export { ScoresheetVersionBaseService } from "../../Application/services/scoresheet/version/ScoresheetVersionBaseService";
export { PlanService }                  from "../../Application/services/plan/PlanService";
export { InstitutionService }           from "../../Application/services/institution/InstitutionService";
export { AdminService }                 from "../../Application/services/admin/AdminService";
export { FacultyManagerService }        from "../../Application/services/facultyManager/FacultyManagerService";
