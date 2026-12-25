import { AttendanceBaseService } from "../../../Application/services/attendance/AttendanceCoreService";
import { AttendanceStatisticsService } from "../../../Application/services/attendance/AttendanceStatisticsService";
import { AttendanceService } from "../../../Application/services/attendance/AttendanceService";
import { SessionBaseService } from "../../../Application/services/session/SessionBaseService";
import { FormBaseService } from "../../../Application/services/form/FormBaseService";
import { FormResponseService } from "../../../Application/services/form/FormResponseService";
import { FormPublicService } from "../../../Application/services/form/FormPublicService";
import { FormService } from "../../../Application/services/form/FormService";
import { FormStudentService } from "../../../Application/services/form/FormStudentService";
import { AccessHelper } from "../../../Application/services/scoresheet/access_helper/AccessHelper";
import { SheetService } from "../../../Application/services/scoresheet/SheetService";
import { ColumnService } from "../../../Application/services/scoresheet/ColumnService";
import { RowService } from "../../../Application/services/scoresheet/RowService";
import { CellService } from "../../../Application/services/scoresheet/CellService";
import { StudentSheetQueryService } from "../../../Application/services/scoresheet/StudentSheetQueryService";
import { EnrollmentService } from "../../../Application/services/scoresheet/shared/EnrollmentService";
import { TransferService } from "../../../Application/services/scoresheet/transfer/TransferService";
import { ScoreSheetService } from "../../../Application/services/scoresheet/ScoreSheetService";
import { ScoreDistributionService } from "../../../Application/services/scoresheet/ScoreDistributionService";
import { BulkGradeImportService } from "../../../Application/services/scoresheet/bulk_import/BulkGradeImportService";
import { ScoresheetVersionBaseService } from "../../../Application/services/scoresheet/version/ScoresheetVersionBaseService";
import { HttpEmailService } from "../../email/HttpEmailService";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildAcademicServices(
  r: AppRepositories,
  logger: ILogger,
  emailService: HttpEmailService,
): Pick<
  AppServices,
  | "attendanceService"
  | "sessionService"
  | "formService"
  | "formStudentService"
  | "scoreSheetService"
  | "bulkGradeImportService"
  | "sheetVersionService"
> {
  const accessHelper = new AccessHelper(r.subjectAssistantRepo);
  const attendanceCoreSvc = new AttendanceBaseService(
    r.attendanceBaseRepo,
    r.enrollmentChecker,
    r.sessionRepo,
    r.studentRepo,
    logger,
    r.subjectAssistantRepo,
    r.subjectEnrollmentRepo,
  );
  const attendanceStatsSvc = new AttendanceStatisticsService(r.attendanceStatsRepo, r.subjectAssistantRepo, r.attendanceWeeklyTrendRepo, r.attendanceHeatmapRepo, logger);
  const attendanceService = new AttendanceService(attendanceCoreSvc, attendanceStatsSvc);
  const sessionService = new SessionBaseService(
    r.sessionRepo,
    r.subjectBaseRepo,
    r.subjectAssistantRepo,
    r.subjectEnrollmentRepo,
    logger,
    r.assistantRepo,
    emailService,
    r.notificationRepo,
  );
  const formService = new FormService(
    new FormBaseService(r.formBaseRepo, r.subjectAssistantRepo),
    new FormResponseService(r.formResponseRepo, r.formPublicRepo, r.formBaseRepo),
    new FormPublicService(r.formPublicRepo),
  );
  const formStudentService = new FormStudentService(r.formStudentRepo, r.subjectEnrollmentRepo);
  const sheetSvc = new SheetService(r.sheetBaseRepo, r.subjectBaseRepo, r.assistantRepo, accessHelper, r.cellRepo);
  const columnSvc = new ColumnService(r.columnRepo, r.sheetBaseRepo, accessHelper, r.cellRepo);
  const rowSvc = new RowService(r.rowRepo, r.sheetBaseRepo, accessHelper, r.cellRepo);
  const cellSvc = new CellService(r.cellRepo, r.rowRepo, r.columnRepo, accessHelper, r.sheetBaseRepo);
  const studentQuerySvc = new StudentSheetQueryService(r.studentSheetQueryRepo, r.sheetBaseRepo, r.subjectEnrollmentRepo);
  const enrollmentSvc = new EnrollmentService(r.sheetBaseRepo, r.rowRepo, r.enrollmentQueryRepo, accessHelper);
  const transferSvc = new TransferService(r.sheetBaseRepo, r.cellRepo, r.rowRepo, accessHelper);
  const distributionSvc = new ScoreDistributionService(r.scoreDistributionRepo, r.sheetBaseRepo, accessHelper, logger);
  const scoreSheetService = new ScoreSheetService(sheetSvc, columnSvc, rowSvc, cellSvc, studentQuerySvc, enrollmentSvc, transferSvc, distributionSvc);
  const bulkGradeImportService = new BulkGradeImportService(r.sheetBaseRepo, r.cellRepo, r.rowRepo, r.enrollmentQueryRepo, accessHelper);
  const sheetVersionService = new ScoresheetVersionBaseService(r.sheetVersionRepo, r.sheetBaseRepo, accessHelper);

  return {
    attendanceService,
    sessionService,
    formService,
    formStudentService,
    scoreSheetService,
    bulkGradeImportService,
    sheetVersionService,
  };
}
