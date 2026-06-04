import type { Db } from "../db/index";
import { AttendanceQueryService }         from "../repositories/report/AttendanceQueryService";
import { AssistantRepository }            from "../repositories/assistant/AssistantRepository";
import { NotificationBaseRepository }     from "../repositories/notification/NotificationBaseRepository";
import { SessionBaseRepository }          from "../repositories/session/SessionBaseRepository";
import { StudentBaseRepository }          from "../repositories/student/StudentBaseRepository";
import { SubjectAssistantBaseRepository } from "../repositories/subject/SubjectAssistantBaseRepository";
import { SheetVersionBaseRepository }     from "../repositories/SheetVersionBaseRepository";
import { AttendanceBaseRepository }       from "../repositories/attendance/AttendanceBaseRepository";
import { AttendanceStatisticsRepository } from "../repositories/attendance/AttendanceStatisticsRepository";
import { EnrollmentChecker }              from "../repositories/student_subject/EnrollmentChecker";
import { FormBaseRepository }             from "../repositories/form/FormBaseRepository";
import { FormResponseRepository }         from "../repositories/form/FormResponseRepository";
import { FormPublicRepository }           from "../repositories/form/FormPublicRepository";
import { ScoreSheetBaseRepository }       from "../repositories/scoresheet/ScoreSheetBaseRepository";
import { ScoreColumnRepository }          from "../repositories/scoresheet/ScoreColumnRepository";
import { ScoreRowRepository }             from "../repositories/scoresheet/ScoreRowRepository";
import { ScoreCellRepository }            from "../repositories/scoresheet/ScoreCellRepository";
import { StudentSheetQueryRepository }    from "../repositories/scoresheet/shared/StudentSheetQueryRepository";
import { EnrollmentQueryRepository }      from "../repositories/subject/EnrollmentQueryRepository";
import { SubjectBaseRepository }          from "../repositories/subject/SubjectBaseRepository";
import { SubjectEnrollmentRepository }    from "../repositories/subject/SubjectEnrollmentRepository";
import { PostRepository }                 from "../repositories/post/PostRepository";
import { PostAttachmentRepository }       from "../repositories/post/PostAttachmentRepository";
import { MaterialRepository }             from "../repositories/material/MaterialRepository";
import { MaterialAttachmentRepository }   from "../repositories/material/MaterialAttachmentRepository";
import { MaterialPublicTokenRepository }  from "../repositories/material/MaterialPublicTokenRepository";
import { QuestionBankRepository }         from "../repositories/knowledge/QuestionBankRepository";
import { QuestionRepository }             from "../repositories/knowledge/QuestionRepository";
import { QuestionTagRepository }          from "../repositories/knowledge/QuestionTagRepository";
import { QuizReadRepository }             from "../repositories/knowledge/QuizReadRepository";
import { QuizWriteRepository }            from "../repositories/knowledge/QuizWriteRepository";
import { QuizAttemptRepository }          from "../repositories/knowledge/QuizAttemptRepository";
import { QuizAttemptLifecycleRepository } from "../repositories/knowledge/QuizAttemptLifecycleRepository";
import { QuizAttemptQueryRepository }     from "../repositories/knowledge/QuizAttemptQueryRepository";
import { PracticalActivityRepository }    from "../repositories/knowledge/PracticalActivityRepository";
import { ActivityAttachmentRepository }   from "../repositories/knowledge/ActivityAttachmentRepository";
import { ActivitySubmissionRepository }   from "../repositories/knowledge/ActivitySubmissionRepository";
import { SuperAdminRepository }           from "../repositories/SuperAdminRepository";
import { FacultyManagerRepository }       from "../repositories/FacultyManagerRepository";
import { LoginCandidateRepository }       from "../repositories/auth/LoginCandidateRepository";
import { UniversityRepository }           from "../repositories/institution/UniversityRepository";
import { FacultyRepository }              from "../repositories/institution/FacultyRepository";
import { DepartmentRepository }           from "../repositories/institution/DepartmentRepository";
import { ChairRepository }                from "../repositories/institution/ChairRepository";
import { StudyProgramRepository }        from "../repositories/institution/StudyProgramRepository";
import { TodoRepository }                from "../repositories/todo/TodoRepository";
import { NewsRepository }                from "../repositories/news/NewsRepository";
import { AuditRepository }              from "../repositories/audit/AuditRepository";
import { DraftRepository }              from "../repositories/draft/DraftRepository";
import { OfficeHoursRepository }        from "../repositories/officeHours/OfficeHoursRepository";
import { FacultyAnalyticsRepository }   from "../repositories/analytics/FacultyAnalyticsRepository";
import { ActivityLogRepository }        from "../repositories/activityLog/ActivityLogRepository";
import { withRepositoryDbLogger } from "../db/loggedDb";
import type { ILogger } from "../../Domain/ports/ILogger";
import { getAppLogger } from "../logging/appLogger";
import type { IActivityLogRepository } from "../../Domain/repositories/activityLog/IActivityLogRepository";
import type { IOfficeHoursRepository } from "../../Domain/repositories/officeHours/IOfficeHoursRepository";
import type { IDraftRepository } from "../../Domain/repositories/draft/IDraftRepository";
import type { IFacultyAnalyticsRepository } from "../../Domain/repositories/analytics/IFacultyAnalyticsRepository";
import type { ILoginCandidateRepository } from "../../Domain/repositories/auth/ILoginCandidateRepository";

export interface AppRepositories {
  attendanceQueryRepo:    AttendanceQueryService;
  assistantRepo:          AssistantRepository;
  notificationRepo:       NotificationBaseRepository;
  sessionRepo:            SessionBaseRepository;
  studentRepo:            StudentBaseRepository;
  subjectAssistantRepo:   SubjectAssistantBaseRepository;
  sheetVersionRepo:       SheetVersionBaseRepository;
  attendanceBaseRepo:     AttendanceBaseRepository;
  attendanceStatsRepo:    AttendanceStatisticsRepository;
  enrollmentChecker:      EnrollmentChecker;
  formBaseRepo:           FormBaseRepository;
  formResponseRepo:       FormResponseRepository;
  formPublicRepo:         FormPublicRepository;
  sheetBaseRepo:          ScoreSheetBaseRepository;
  columnRepo:             ScoreColumnRepository;
  rowRepo:                ScoreRowRepository;
  cellRepo:               ScoreCellRepository;
  studentSheetQueryRepo:  StudentSheetQueryRepository;
  enrollmentQueryRepo:    EnrollmentQueryRepository;
  subjectBaseRepo:        SubjectBaseRepository;
  subjectEnrollmentRepo:  SubjectEnrollmentRepository;
  postRepo:               PostRepository;
  postAttachmentRepo:     PostAttachmentRepository;
  materialRepo:                MaterialRepository;
  materialAttachmentRepo:      MaterialAttachmentRepository;
  materialPublicTokenRepo:     MaterialPublicTokenRepository;
  questionBankRepo:       QuestionBankRepository;
  questionRepo:           QuestionRepository;
  questionTagRepo:        QuestionTagRepository;
  quizReadRepo:           QuizReadRepository;
  quizWriteRepo:          QuizWriteRepository;
  quizAttemptRepo:        QuizAttemptRepository;
  practicalRepo:          PracticalActivityRepository;
  superAdminRepo:         SuperAdminRepository;
  facultyManagerRepo:     FacultyManagerRepository;
  loginCandidateRepo:     ILoginCandidateRepository;
  universityRepo:         UniversityRepository;
  facultyRepo:            FacultyRepository;
  departmentRepo:         DepartmentRepository;
  chairRepo:              ChairRepository;
  studyProgramRepo:       StudyProgramRepository;
  todoRepo:               TodoRepository;
  newsRepo:               NewsRepository;
  auditRepo:              AuditRepository;
  draftRepo:              IDraftRepository;
  officeHoursRepo:        IOfficeHoursRepository;
  facultyAnalyticsRepo:   IFacultyAnalyticsRepository;
  activityLogRepo:        IActivityLogRepository;
}

export function buildRepositories(db: Db, logger: ILogger = getAppLogger()): AppRepositories {
  const repoDb = (name: string): Db => withRepositoryDbLogger(db, name, logger);
  const quizAttemptDb = repoDb("QuizAttemptRepository");
  const practicalDb = repoDb("PracticalActivityRepository");
  const activityAttachmentRepo = new ActivityAttachmentRepository(practicalDb, logger);
  const activitySubmissionRepo = new ActivitySubmissionRepository(practicalDb, logger);
  const quizAttemptLifecycleRepo = new QuizAttemptLifecycleRepository(quizAttemptDb, logger);
  const quizAttemptQueryRepo = new QuizAttemptQueryRepository(quizAttemptDb, logger);

  return {
    attendanceQueryRepo:    new AttendanceQueryService(repoDb("AttendanceQueryService")),
    assistantRepo:          new AssistantRepository(repoDb("AssistantRepository")),
    notificationRepo:       new NotificationBaseRepository(repoDb("NotificationBaseRepository")),
    sessionRepo:            new SessionBaseRepository(repoDb("SessionBaseRepository")),
    studentRepo:            new StudentBaseRepository(repoDb("StudentBaseRepository")),
    subjectAssistantRepo:   new SubjectAssistantBaseRepository(repoDb("SubjectAssistantBaseRepository")),
    sheetVersionRepo:       new SheetVersionBaseRepository(repoDb("SheetVersionBaseRepository")),
    attendanceBaseRepo:     new AttendanceBaseRepository(repoDb("AttendanceBaseRepository")),
    attendanceStatsRepo:    new AttendanceStatisticsRepository(repoDb("AttendanceStatisticsRepository")),
    enrollmentChecker:      new EnrollmentChecker(repoDb("EnrollmentChecker")),
    formBaseRepo:           new FormBaseRepository(repoDb("FormBaseRepository")),
    formResponseRepo:       new FormResponseRepository(repoDb("FormResponseRepository")),
    formPublicRepo:         new FormPublicRepository(repoDb("FormPublicRepository")),
    sheetBaseRepo:          new ScoreSheetBaseRepository(repoDb("ScoreSheetBaseRepository")),
    columnRepo:             new ScoreColumnRepository(repoDb("ScoreColumnRepository")),
    rowRepo:                new ScoreRowRepository(repoDb("ScoreRowRepository")),
    cellRepo:               new ScoreCellRepository(repoDb("ScoreCellRepository")),
    studentSheetQueryRepo:  new StudentSheetQueryRepository(repoDb("StudentSheetQueryRepository")),
    enrollmentQueryRepo:    new EnrollmentQueryRepository(repoDb("EnrollmentQueryRepository")),
    subjectBaseRepo:        new SubjectBaseRepository(repoDb("SubjectBaseRepository")),
    subjectEnrollmentRepo:  new SubjectEnrollmentRepository(repoDb("SubjectEnrollmentRepository")),
    postRepo:               new PostRepository(repoDb("PostRepository")),
    postAttachmentRepo:     new PostAttachmentRepository(repoDb("PostAttachmentRepository")),
    materialRepo:                new MaterialRepository(repoDb("MaterialRepository")),
    materialAttachmentRepo:      new MaterialAttachmentRepository(repoDb("MaterialAttachmentRepository")),
    materialPublicTokenRepo:     new MaterialPublicTokenRepository(repoDb("MaterialPublicTokenRepository")),
    questionBankRepo:       new QuestionBankRepository(repoDb("QuestionBankRepository"), logger),
    questionRepo:           new QuestionRepository(repoDb("QuestionRepository"), logger),
    questionTagRepo:        new QuestionTagRepository(repoDb("QuestionTagRepository"), logger),
    quizReadRepo:           new QuizReadRepository(repoDb("QuizReadRepository"), logger),
    quizWriteRepo:          new QuizWriteRepository(repoDb("QuizWriteRepository"), logger),
    quizAttemptRepo:        new QuizAttemptRepository(quizAttemptLifecycleRepo, quizAttemptQueryRepo),
    practicalRepo:          new PracticalActivityRepository(practicalDb, logger, activityAttachmentRepo, activitySubmissionRepo),
    superAdminRepo:         new SuperAdminRepository(repoDb("SuperAdminRepository")),
    facultyManagerRepo:     new FacultyManagerRepository(repoDb("FacultyManagerRepository")),
    loginCandidateRepo:     new LoginCandidateRepository(repoDb("LoginCandidateRepository")),
    universityRepo:         new UniversityRepository(repoDb("UniversityRepository")),
    facultyRepo:            new FacultyRepository(repoDb("FacultyRepository"), logger),
    departmentRepo:         new DepartmentRepository(repoDb("DepartmentRepository")),
    chairRepo:              new ChairRepository(repoDb("ChairRepository")),
    studyProgramRepo:       new StudyProgramRepository(repoDb("StudyProgramRepository")),
    todoRepo:               new TodoRepository(repoDb("TodoRepository")),
    newsRepo:               new NewsRepository(repoDb("NewsRepository")),
    auditRepo:              new AuditRepository(repoDb("AuditRepository")),
    draftRepo:              new DraftRepository(repoDb("DraftRepository")),
    officeHoursRepo:        new OfficeHoursRepository(repoDb("OfficeHoursRepository")),
    facultyAnalyticsRepo:   new FacultyAnalyticsRepository(repoDb("FacultyAnalyticsRepository")),
    activityLogRepo:        new ActivityLogRepository(repoDb("ActivityLogRepository")),
  };
}
