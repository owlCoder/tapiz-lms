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
import { QuestionTagRepository }          from "../repositories/knowledge/QuestionTagRepository";
import { QuizRepository }                 from "../repositories/knowledge/QuizRepository";
import { PracticalActivityRepository }    from "../repositories/knowledge/PracticalActivityRepository";
import { SuperAdminRepository }           from "../repositories/SuperAdminRepository";
import { FacultyManagerRepository }       from "../repositories/FacultyManagerRepository";
import { UniversityRepository }           from "../repositories/institution/UniversityRepository";
import { FacultyRepository }              from "../repositories/institution/FacultyRepository";
import { DepartmentRepository }           from "../repositories/institution/DepartmentRepository";
import { ChairRepository }                from "../repositories/institution/ChairRepository";
import { TodoRepository }                from "../repositories/todo/TodoRepository";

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
  return {
    attendanceQueryRepo:    new AttendanceQueryService(db),
    assistantRepo:          new AssistantRepository(db),
    notificationRepo:       new NotificationBaseRepository(db),
    sessionRepo:            new SessionBaseRepository(db),
    studentRepo:            new StudentBaseRepository(db),
    subjectAssistantRepo:   new SubjectAssistantBaseRepository(db),
    sheetVersionRepo:       new SheetVersionBaseRepository(db),
    attendanceBaseRepo:     new AttendanceBaseRepository(db),
    attendanceStatsRepo:    new AttendanceStatisticsRepository(db),
    enrollmentChecker:      new EnrollmentChecker(db),
    formBaseRepo:           new FormBaseRepository(db),
    formResponseRepo:       new FormResponseRepository(db),
    formPublicRepo:         new FormPublicRepository(db),
    sheetBaseRepo:          new ScoreSheetBaseRepository(db),
    columnRepo:             new ScoreColumnRepository(db),
    rowRepo:                new ScoreRowRepository(db),
    cellRepo:               new ScoreCellRepository(db),
    studentSheetQueryRepo:  new StudentSheetQueryRepository(db),
    enrollmentQueryRepo:    new EnrollmentQueryRepository(db),
    subjectBaseRepo:        new SubjectBaseRepository(db),
    subjectEnrollmentRepo:  new SubjectEnrollmentRepository(db),
    postRepo:               new PostRepository(db),
    postAttachmentRepo:     new PostAttachmentRepository(db),
    materialRepo:                new MaterialRepository(db),
    materialAttachmentRepo:      new MaterialAttachmentRepository(db),
    materialPublicTokenRepo:     new MaterialPublicTokenRepository(db),
    questionBankRepo:       new QuestionBankRepository(db),
    questionTagRepo:        new QuestionTagRepository(db),
    quizRepo:               new QuizRepository(db),
    practicalRepo:          new PracticalActivityRepository(db),
    superAdminRepo:         new SuperAdminRepository(db),
    facultyManagerRepo:     new FacultyManagerRepository(db),
    universityRepo:         new UniversityRepository(db),
    facultyRepo:            new FacultyRepository(db),
    departmentRepo:         new DepartmentRepository(db),
    chairRepo:              new ChairRepository(db),
    todoRepo:               new TodoRepository(db),
  };
}
