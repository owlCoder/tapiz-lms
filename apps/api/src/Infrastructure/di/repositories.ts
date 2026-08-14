import type { Db } from "../db/index";
import { withRepositoryDbLogger } from "../db/loggedDb";
import type { ILogger } from "../../Domain/ports/ILogger";
import { getAppLogger } from "../logging/appLogger";
import type { IActivityLogRepository } from "../../Domain/repositories/activityLog/IActivityLogRepository";
import type { IOfficeHoursRepository } from "../../Domain/repositories/officeHours/IOfficeHoursRepository";
import type { IDraftRepository } from "../../Domain/repositories/draft/IDraftRepository";
import type { IFacultyAnalyticsRepository } from "../../Domain/repositories/analytics/IFacultyAnalyticsRepository";
import type { ILoginCandidateRepository } from "../../Domain/repositories/auth/ILoginCandidateRepository";
import type { IWebauthnCredentialRepository } from "../../Domain/repositories/auth/IWebauthnCredentialRepository";
import type { ILoginEventRepository } from "../../Domain/repositories/auth/ILoginEventRepository";
import type { IRefreshTokenRepository } from "../../Domain/repositories/auth/IRefreshTokenRepository";
import type { IOAuthProfileRepository } from "../../Domain/repositories/oauth/IOAuthProfileRepository";
import type { IOAuthGrantRepository } from "../../Domain/repositories/oauth/IOAuthGrantRepository";
import { buildAuthRepositories } from "./repositories/buildAuthRepositories";
import { buildOAuthRepositories } from "./repositories/buildOAuthRepositories";
import { buildSubjectRepositories } from "./repositories/buildSubjectRepositories";
import { buildAcademicRepositories } from "./repositories/buildAcademicRepositories";
import { buildKnowledgeRepositories } from "./repositories/buildKnowledgeRepositories";
import { buildInstitutionRepositories } from "./repositories/buildInstitutionRepositories";
import { buildContentRepositories } from "./repositories/buildContentRepositories";
import { buildFlashcardRepositories } from "./repositories/buildFlashcardRepositories";
import { buildDocumentRepositories } from "./repositories/buildDocumentRepositories";
import { DocumentRepository } from "../repositories/documents/DocumentRepository";
import { DocumentFolderRepository } from "../repositories/documents/DocumentFolderRepository";
import { DocumentTemplateRepository } from "../repositories/documents/DocumentTemplateRepository";
import { buildDeckRepositories } from "./repositories/buildDeckRepositories";
import { DeckRepository } from "../repositories/decks/DeckRepository";
import { DeckFolderRepository } from "../repositories/decks/DeckFolderRepository";
import { AttendanceQueryService } from "../repositories/report/AttendanceQueryService";
import { AssistantRepository } from "../repositories/assistant/AssistantRepository";
import { NotificationBaseRepository } from "../repositories/notification/NotificationBaseRepository";
import { SessionBaseRepository } from "../repositories/session/SessionBaseRepository";
import { StudentBaseRepository } from "../repositories/student/StudentBaseRepository";
import { SubjectAssistantBaseRepository } from "../repositories/subject/SubjectAssistantBaseRepository";
import { SheetVersionBaseRepository } from "../repositories/SheetVersionBaseRepository";
import { AttendanceBaseRepository } from "../repositories/attendance/AttendanceBaseRepository";
import { AttendanceStatisticsRepository } from "../repositories/attendance/AttendanceStatisticsRepository";
import { AttendanceWeeklyTrendRepository } from "../repositories/attendance/AttendanceWeeklyTrendRepository";
import { AttendanceHeatmapRepository } from "../repositories/attendance/AttendanceHeatmapRepository";
import { EnrollmentChecker } from "../repositories/student_subject/EnrollmentChecker";
import { FormBaseRepository } from "../repositories/form/FormBaseRepository";
import { FormResponseRepository } from "../repositories/form/FormResponseRepository";
import { FormPublicRepository } from "../repositories/form/FormPublicRepository";
import { FormStudentRepository } from "../repositories/form/FormStudentRepository";
import { ScoreSheetBaseRepository } from "../repositories/scoresheet/ScoreSheetBaseRepository";
import { ScoreColumnRepository } from "../repositories/scoresheet/ScoreColumnRepository";
import { ScoreRowRepository } from "../repositories/scoresheet/ScoreRowRepository";
import { ScoreCellRepository } from "../repositories/scoresheet/ScoreCellRepository";
import { StudentSheetQueryRepository } from "../repositories/scoresheet/shared/StudentSheetQueryRepository";
import { ScoreDistributionRepository } from "../repositories/scoresheet/ScoreDistributionRepository";
import { EnrollmentQueryRepository } from "../repositories/subject/EnrollmentQueryRepository";
import { SubjectBaseRepository } from "../repositories/subject/SubjectBaseRepository";
import { SubjectEnrollmentRepository } from "../repositories/subject/SubjectEnrollmentRepository";
import { SubjectTemplateRepository } from "../repositories/subject/SubjectTemplateRepository";
import { PostRepository } from "../repositories/post/PostRepository";
import { PostTemplateRepository } from "../repositories/post/PostTemplateRepository";
import { PostAttachmentRepository } from "../repositories/post/PostAttachmentRepository";
import { MaterialRepository } from "../repositories/material/MaterialRepository";
import { MaterialAttachmentRepository } from "../repositories/material/MaterialAttachmentRepository";
import { MaterialPublicTokenRepository } from "../repositories/material/MaterialPublicTokenRepository";
import { FlashcardSetRepository } from "../repositories/flashcard/FlashcardSetRepository";
import { FlashcardRepository } from "../repositories/flashcard/FlashcardRepository";
import { FlashcardPublicTokenRepository } from "../repositories/flashcard/FlashcardPublicTokenRepository";
import { PublishedFlashcardSetRepository } from "../repositories/flashcard/PublishedFlashcardSetRepository";
import { QuestionBankRepository } from "../repositories/knowledge/QuestionBankRepository";
import { QuestionRepository } from "../repositories/knowledge/QuestionRepository";
import { QuestionTagRepository } from "../repositories/knowledge/QuestionTagRepository";
import { QuizReadRepository } from "../repositories/knowledge/QuizReadRepository";
import { QuizWriteRepository } from "../repositories/knowledge/QuizWriteRepository";
import { QuizTeamWindowRepository } from "../repositories/knowledge/QuizTeamWindowRepository";
import { QuizAttemptRepository } from "../repositories/knowledge/QuizAttemptRepository";
import { PracticalActivityRepository } from "../repositories/knowledge/PracticalActivityRepository";
import { SuperAdminRepository } from "../repositories/SuperAdminRepository";
import { FacultyManagerRepository } from "../repositories/FacultyManagerRepository";
import { UniversityRepository } from "../repositories/institution/UniversityRepository";
import { FacultyRepository } from "../repositories/institution/FacultyRepository";
import { DepartmentRepository } from "../repositories/institution/DepartmentRepository";
import type { DepartmentQuotaRepository } from "../repositories/institution/DepartmentQuotaRepository";
import { ChairRepository } from "../repositories/institution/ChairRepository";
import { StudyProgramRepository } from "../repositories/institution/StudyProgramRepository";
import { TodoRepository } from "../repositories/todo/TodoRepository";
import { NewsRepository } from "../repositories/news/NewsRepository";
import { AuditRepository } from "../repositories/audit/AuditRepository";
import { buildInfraRepositories, type InfraRepositories } from "./repositories/buildInfraRepositories";
import { buildPlanningRepositories, type PlanningRepositories } from "./repositories/buildPlanningRepositories";
import { buildCalendarRepositories, type CalendarRepositories } from "./repositories/buildCalendarRepositories";
import { buildContentLibraryRepositories, type ContentLibraryRepositories } from "./repositories/buildContentLibraryRepositories";
import { buildApiKeyRepositories } from "./repositories/buildApiKeyRepositories";
import { buildResourceBookingRepositories } from "./repositories/buildResourceBookingRepositories";
import type { IResourceBookingRepository } from "../../Domain/repositories/resourceBooking/IResourceBookingRepository";
import { buildTimetableRepositories } from "./repositories/buildTimetableRepositories";
import type { ITimetableRepository } from "../../Domain/repositories/timetable/ITimetableRepository";
import type { IAgendaRepository } from "../../Domain/repositories/agenda/IAgendaRepository";
import { AgendaRepository } from "../repositories/agenda/AgendaRepository";
import type { ApiKeyRepository } from "../repositories/apiKey/ApiKeyRepository";
import type { IntegrationRepository } from "../repositories/integration/IntegrationRepository";
import { ApiContractRepository } from "../repositories/apiContract/ApiContractRepository";
import { DataQualityRepository } from "../repositories/dataQuality/DataQualityRepository";
import { DataQualityRemediationRepository } from "../repositories/dataQuality/DataQualityRemediationRepository";
import { ApiUsageRepository } from "../repositories/apiUsage/ApiUsageRepository";
import { WebhookRepository } from "../repositories/webhook/WebhookRepository";
import type { IWebhookRepository } from "../../Domain/repositories/webhook/IWebhookRepository";
import { SisSyncRepository } from "../repositories/sisSync/SisSyncRepository";
import type { ISisSyncRepository } from "../../Domain/repositories/sisSync/ISisSyncRepository";
import { buildCoursePreviewRepositories, type CoursePreviewRepositories } from "./repositories/buildCoursePreviewRepositories";
import type { ICourseHealthRepository } from "../../Domain/repositories/courseHealth/ICourseHealthRepository";
import { buildCourseHealthRepositories } from "./repositories/buildCourseHealthRepositories";
import { buildCourseDesignRepositories, type CourseDesignRepositories } from "./repositories/buildCourseDesignRepositories";

export interface AppRepositories extends PlanningRepositories, CalendarRepositories, ContentLibraryRepositories, InfraRepositories, CoursePreviewRepositories, CourseDesignRepositories {
  attendanceQueryRepo:    AttendanceQueryService;
  assistantRepo:          AssistantRepository;
  notificationRepo:       NotificationBaseRepository;
  sessionRepo:            SessionBaseRepository;
  studentRepo:            StudentBaseRepository;
  subjectAssistantRepo:   SubjectAssistantBaseRepository;
  sheetVersionRepo:       SheetVersionBaseRepository;
  attendanceBaseRepo:     AttendanceBaseRepository;
  attendanceStatsRepo:    AttendanceStatisticsRepository;
  attendanceWeeklyTrendRepo: AttendanceWeeklyTrendRepository;
  attendanceHeatmapRepo:  AttendanceHeatmapRepository;
  enrollmentChecker:      EnrollmentChecker;
  formBaseRepo:           FormBaseRepository;
  formResponseRepo:       FormResponseRepository;
  formPublicRepo:         FormPublicRepository;
  formStudentRepo:        FormStudentRepository;
  sheetBaseRepo:          ScoreSheetBaseRepository;
  columnRepo:             ScoreColumnRepository;
  rowRepo:                ScoreRowRepository;
  cellRepo:               ScoreCellRepository;
  studentSheetQueryRepo:  StudentSheetQueryRepository;
  scoreDistributionRepo:  ScoreDistributionRepository;
  enrollmentQueryRepo:    EnrollmentQueryRepository;
  subjectBaseRepo:        SubjectBaseRepository;
  subjectEnrollmentRepo:  SubjectEnrollmentRepository;
  subjectTemplateRepo:    SubjectTemplateRepository;
  postRepo:               PostRepository;
  postTemplateRepo:       PostTemplateRepository;
  postAttachmentRepo:     PostAttachmentRepository;
  materialRepo:                MaterialRepository;
  materialAttachmentRepo:      MaterialAttachmentRepository;
  materialPublicTokenRepo:     MaterialPublicTokenRepository;
  flashcardSetRepo:            FlashcardSetRepository;
  flashcardRepo:               FlashcardRepository;
  flashcardPublicTokenRepo:    FlashcardPublicTokenRepository;
  publishedFlashcardSetRepo:   PublishedFlashcardSetRepository;
  questionBankRepo:       QuestionBankRepository;
  questionRepo:           QuestionRepository;
  questionTagRepo:        QuestionTagRepository;
  quizReadRepo:           QuizReadRepository;
  quizWriteRepo:          QuizWriteRepository;
  quizAttemptRepo:        QuizAttemptRepository;
  quizTeamWindowRepo:     QuizTeamWindowRepository;
  practicalRepo:          PracticalActivityRepository;
  superAdminRepo:         SuperAdminRepository;
  facultyManagerRepo:     FacultyManagerRepository;
  loginCandidateRepo:     ILoginCandidateRepository;
  webauthnCredentialRepo: IWebauthnCredentialRepository;
  loginEventRepo:         ILoginEventRepository;
  refreshTokenRepo:       IRefreshTokenRepository;
  oauthProfileRepo:       IOAuthProfileRepository;
  oauthGrantRepo:         IOAuthGrantRepository;
  universityRepo:         UniversityRepository;
  facultyRepo:            FacultyRepository;
  departmentRepo:         DepartmentRepository;
  departmentQuotaRepo:    DepartmentQuotaRepository;
  chairRepo:              ChairRepository;
  studyProgramRepo:       StudyProgramRepository;
  todoRepo:               TodoRepository;
  newsRepo:               NewsRepository;
  auditRepo:              AuditRepository;
  draftRepo:              IDraftRepository;
  officeHoursRepo:        IOfficeHoursRepository;
  facultyAnalyticsRepo:   IFacultyAnalyticsRepository;
  activityLogRepo:        IActivityLogRepository;
  documentRepo:           DocumentRepository;
  documentFolderRepo:     DocumentFolderRepository;
  documentTemplateRepo:   DocumentTemplateRepository;
  deckRepo:               DeckRepository;
  deckFolderRepo:         DeckFolderRepository;
  apiKeyRepo:             ApiKeyRepository;
  integrationRepo:        IntegrationRepository;
  apiContractRepo:        ApiContractRepository;
  dataQualityRepo:        DataQualityRepository;
  dataQualityRemediationRepo: DataQualityRemediationRepository;
  apiUsageRepo:           ApiUsageRepository;
  webhookRepo:            IWebhookRepository;
  sisSyncRepo:            ISisSyncRepository;
  resourceBookingRepo:    IResourceBookingRepository;
  timetableRepo:          ITimetableRepository;
  agendaRepo:             IAgendaRepository;
  courseHealthRepo:       ICourseHealthRepository;
}

export function buildRepositories(db: Db, logger: ILogger = getAppLogger()): AppRepositories {
  const repoDb = (name: string): Db => withRepositoryDbLogger(db, name, logger);

  return {
    ...buildAuthRepositories(repoDb),
    ...buildOAuthRepositories(repoDb),
    ...buildSubjectRepositories(repoDb),
    ...buildAcademicRepositories(repoDb),
    ...buildKnowledgeRepositories(repoDb, logger),
    ...buildInstitutionRepositories(repoDb, logger),
    ...buildContentRepositories(repoDb, logger),
    ...buildFlashcardRepositories(repoDb),
    ...buildDocumentRepositories(repoDb),
    ...buildDeckRepositories(repoDb),
    ...buildPlanningRepositories(repoDb),
    ...buildCalendarRepositories(),
    ...buildContentLibraryRepositories(),
    ...buildCoursePreviewRepositories(repoDb),
    ...buildCourseHealthRepositories(logger),
    ...buildCourseDesignRepositories(repoDb),
    ...buildInfraRepositories(repoDb, logger),
    ...buildApiKeyRepositories(repoDb),
    apiContractRepo: new ApiContractRepository(repoDb("ApiContractRepository")),
    dataQualityRepo: new DataQualityRepository(repoDb("DataQualityRepository")),
    dataQualityRemediationRepo: new DataQualityRemediationRepository(repoDb("DataQualityRemediationRepository")),
    apiUsageRepo: new ApiUsageRepository(repoDb("ApiUsageRepository")),
    webhookRepo: new WebhookRepository(repoDb("WebhookRepository")),
    sisSyncRepo: new SisSyncRepository(repoDb("SisSyncRepository")),
    ...buildResourceBookingRepositories(repoDb),
    ...buildTimetableRepositories(repoDb),
    agendaRepo: new AgendaRepository(repoDb("AgendaRepository")),
  };
}
