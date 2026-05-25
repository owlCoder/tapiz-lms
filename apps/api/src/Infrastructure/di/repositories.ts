import type { Db } from "@Infrastructure/db/index";
import { AttendanceQueryService }         from "@Infrastructure/repositories/report/AttendanceQueryService";
import { AssistantRepository }            from "@Infrastructure/repositories/assistant/AssistantRepository";
import { NotificationBaseRepository }     from "@Infrastructure/repositories/notification/NotificationBaseRepository";
import { SessionBaseRepository }          from "@Infrastructure/repositories/session/SessionBaseRepository";
import { StudentBaseRepository }          from "@Infrastructure/repositories/student/StudentBaseRepository";
import { SubjectAssistantBaseRepository } from "@Infrastructure/repositories/subject/SubjectAssistantBaseRepository";
import { SheetVersionBaseRepository }     from "@Infrastructure/repositories/SheetVersionBaseRepository";
import { AttendanceBaseRepository }       from "@Infrastructure/repositories/attendance/AttendanceBaseRepository";
import { AttendanceStatisticsRepository } from "@Infrastructure/repositories/attendance/AttendanceStatisticsRepository";
import { EnrollmentChecker }              from "@Infrastructure/repositories/student_subject/EnrollmentChecker";
import { FormBaseRepository }             from "@Infrastructure/repositories/form/FormBaseRepository";
import { FormResponseRepository }         from "@Infrastructure/repositories/form/FormResponseRepository";
import { FormPublicRepository }           from "@Infrastructure/repositories/form/FormPublicRepository";
import { ScoreSheetBaseRepository }       from "@Infrastructure/repositories/scoresheet/ScoreSheetBaseRepository";
import { ScoreColumnRepository }          from "@Infrastructure/repositories/scoresheet/ScoreColumnRepository";
import { ScoreRowRepository }             from "@Infrastructure/repositories/scoresheet/ScoreRowRepository";
import { ScoreCellRepository }            from "@Infrastructure/repositories/scoresheet/ScoreCellRepository";
import { StudentSheetQueryRepository }    from "@Infrastructure/repositories/scoresheet/shared/StudentSheetQueryRepository";
import { EnrollmentQueryRepository }      from "@Infrastructure/repositories/subject/EnrollmentQueryRepository";
import { SubjectBaseRepository }          from "@Infrastructure/repositories/subject/SubjectBaseRepository";
import { SubjectEnrollmentRepository }    from "@Infrastructure/repositories/subject/SubjectEnrollmentRepository";
import { PostRepository }                 from "@Infrastructure/repositories/post/PostRepository";
import { PostAttachmentRepository }       from "@Infrastructure/repositories/post/PostAttachmentRepository";
import { MaterialRepository }             from "@Infrastructure/repositories/material/MaterialRepository";
import { MaterialAttachmentRepository }   from "@Infrastructure/repositories/material/MaterialAttachmentRepository";
import { MaterialPublicTokenRepository }  from "@Infrastructure/repositories/material/MaterialPublicTokenRepository";
import { QuestionBankRepository }         from "@Infrastructure/repositories/knowledge/QuestionBankRepository";
import { QuestionTagRepository }          from "@Infrastructure/repositories/knowledge/QuestionTagRepository";
import { QuizRepository }                 from "@Infrastructure/repositories/knowledge/QuizRepository";
import { PracticalActivityRepository }    from "@Infrastructure/repositories/knowledge/PracticalActivityRepository";
import { SuperAdminRepository }           from "@Infrastructure/repositories/SuperAdminRepository";
import { FacultyManagerRepository }       from "@Infrastructure/repositories/FacultyManagerRepository";
import { UniversityRepository }           from "@Infrastructure/repositories/institution/UniversityRepository";
import { FacultyRepository }              from "@Infrastructure/repositories/institution/FacultyRepository";
import { DepartmentRepository }           from "@Infrastructure/repositories/institution/DepartmentRepository";
import { ChairRepository }                from "@Infrastructure/repositories/institution/ChairRepository";
import { TodoRepository }                from "@Infrastructure/repositories/todo/TodoRepository";
import { withRepositoryDbLogger } from "@Infrastructure/db/loggedDb";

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
  questionTagRepo:        QuestionTagRepository;
  quizRepo:               QuizRepository;
  practicalRepo:          PracticalActivityRepository;
  superAdminRepo:         SuperAdminRepository;
  facultyManagerRepo:     FacultyManagerRepository;
  universityRepo:         UniversityRepository;
  facultyRepo:            FacultyRepository;
  departmentRepo:         DepartmentRepository;
  chairRepo:              ChairRepository;
  todoRepo:               TodoRepository;
}

export function buildRepositories(db: Db): AppRepositories {
  const repoDb = (name: string): Db => withRepositoryDbLogger(db, name);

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
    questionBankRepo:       new QuestionBankRepository(repoDb("QuestionBankRepository")),
    questionTagRepo:        new QuestionTagRepository(repoDb("QuestionTagRepository")),
    quizRepo:               new QuizRepository(repoDb("QuizRepository")),
    practicalRepo:          new PracticalActivityRepository(repoDb("PracticalActivityRepository")),
    superAdminRepo:         new SuperAdminRepository(repoDb("SuperAdminRepository")),
    facultyManagerRepo:     new FacultyManagerRepository(repoDb("FacultyManagerRepository")),
    universityRepo:         new UniversityRepository(repoDb("UniversityRepository")),
    facultyRepo:            new FacultyRepository(repoDb("FacultyRepository")),
    departmentRepo:         new DepartmentRepository(repoDb("DepartmentRepository")),
    chairRepo:              new ChairRepository(repoDb("ChairRepository")),
    todoRepo:               new TodoRepository(repoDb("TodoRepository")),
  };
}
