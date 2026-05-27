import type { Hono } from "hono";
import type { Db } from "../db/index";
import { buildRepositories } from "./repositories";
import { buildServices } from "./services";
import { configureAttendanceBuffer, startAttendanceFlushWorker } from "../cache/attendanceBuffer";
import { createLogger } from "../logging/logger";
import { setAppLogger } from "../logging/appLogger";
import { setValkeyLogger } from "../cache/valkeyClient";
import { createAuthRouter }           from "../../Presentation/routes/authRoutes";
import { createAttendanceRouter }     from "../../Presentation/routes/attendanceRoutes";
import { createAssistantRouter }      from "../../Presentation/routes/assistantRoutes";
import { createFormRouter }           from "../../Presentation/routes/formRoutes";
import { createMaterialRouter }       from "../../Presentation/routes/materialRoutes";
import { createPublicMaterialRouter } from "../../Presentation/routes/materialPublicRoutes";
import { createNotificationRouter }   from "../../Presentation/routes/notificationRoutes";
import { createPostRouter }           from "../../Presentation/routes/postRoutes";
import { createReportRouter }         from "../../Presentation/routes/reportRoutes";
import { createScoreSheetRouter }     from "../../Presentation/routes/scoreSheetRoutes";
import { createSessionRouter }        from "../../Presentation/routes/sessionRoutes";
import { createStudentRouter }        from "../../Presentation/routes/studentRoutes";
import { createSubjectRouter }        from "../../Presentation/routes/subjectRoutes";
import { createSheetVersionRouter }   from "../../Presentation/routes/scoresheetVersionRoutes";
import { createHealthRouter }         from "../../Presentation/routes/healthRoutes";
import { createMaintenanceRouter }    from "../../Presentation/routes/maintenanceRoutes";
import { createKnowledgeRouter }      from "../../Presentation/routes/knowledgeRoutes";
import { createInstitutionRouter }    from "../../Presentation/routes/institutionRoutes";
import { createAdminRouter }          from "../../Presentation/routes/adminRoutes";
import { createFacultyManagerRouter } from "../../Presentation/routes/facultyManagerRoutes";
import { createStatusRouter }         from "../../Presentation/routes/statusRoutes";
import { createTodoRouter }           from "../../Presentation/routes/todoRoutes";
import { createNewsRouter }           from "../../Presentation/routes/newsRoutes";
import { createAttendanceFlushRouter } from "../../Presentation/routes/attendanceFlushRoutes";

export interface AppRouters {
  auth:              Hono;
  attendance:        Hono;
  attendanceFlush:   Hono;
  assistant:      Hono;
  form:           Hono;
  material:       Hono;
  publicMaterial: Hono;
  notification:   Hono;
  post:           Hono;
  report:         Hono;
  scoreSheet:     Hono;
  session:        Hono;
  student:        Hono;
  subject:        Hono;
  versionHistory: Hono;
  health:         Hono;
  maintenance:    Hono;
  knowledge:      Hono;
  institution:    Hono;
  admin:          Hono;
  facultyManager: Hono;
  status:         Hono;
  todos:          Hono;
  news:           Hono;
}

export function buildContainer(db: Db): AppRouters {
  const logger = createLogger();
  setAppLogger(logger);
  setValkeyLogger(logger);

  const repos    = buildRepositories(db, logger);
  const services = buildServices(repos, logger);
  configureAttendanceBuffer({ db, logger: services.logger });

  return {
    auth:            createAuthRouter(services.authService, services.twoFactorService),
    attendance:      createAttendanceRouter(services.attendanceService),
    attendanceFlush: createAttendanceFlushRouter(),
    assistant:      createAssistantRouter(services.assistantService),
    form:           createFormRouter(services.formService),
    material:       createMaterialRouter(services.materialService, services.materialPublicTokenService),
    publicMaterial: createPublicMaterialRouter(services.materialPublicTokenService),
    notification:   createNotificationRouter(services.notificationService),
    post:           createPostRouter(services.postService),
    report:         createReportRouter(services.reportService),
    scoreSheet:     createScoreSheetRouter(services.scoreSheetService),
    session:        createSessionRouter(services.sessionService),
    student:        createStudentRouter(services.studentService),
    subject:        createSubjectRouter(services.subjectService),
    versionHistory: createSheetVersionRouter(services.sheetVersionService),
    health:         createHealthRouter(services.logger),
    maintenance:    createMaintenanceRouter(services.maintenanceService),
    knowledge:      createKnowledgeRouter(services.quizService, services.bankService, services.practicalService, services.submissionService, services.questionTagService),
    institution:    createInstitutionRouter(services.institutionService),
    admin:          createAdminRouter(services.adminService, services.institutionService),
    facultyManager: createFacultyManagerRouter(services.fmService),
    status:         createStatusRouter(),
    todos:          createTodoRouter(services.todoService),
    news:           createNewsRouter(services.newsService),
  };
}

export function startWorkers(): void {
  startAttendanceFlushWorker();
}
