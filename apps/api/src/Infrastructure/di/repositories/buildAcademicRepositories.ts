import type { Db } from "../../db/index";
import { AttendanceQueryService } from "../../repositories/report/AttendanceQueryService";
import { SessionBaseRepository } from "../../repositories/session/SessionBaseRepository";
import { SheetVersionBaseRepository } from "../../repositories/SheetVersionBaseRepository";
import { AttendanceBaseRepository } from "../../repositories/attendance/AttendanceBaseRepository";
import { AttendanceStatisticsRepository } from "../../repositories/attendance/AttendanceStatisticsRepository";
import { AttendanceWeeklyTrendRepository } from "../../repositories/attendance/AttendanceWeeklyTrendRepository";
import { AttendanceHeatmapRepository } from "../../repositories/attendance/AttendanceHeatmapRepository";
import { FormBaseRepository } from "../../repositories/form/FormBaseRepository";
import { FormResponseRepository } from "../../repositories/form/FormResponseRepository";
import { FormPublicRepository } from "../../repositories/form/FormPublicRepository";
import { FormStudentRepository } from "../../repositories/form/FormStudentRepository";
import { ScoreSheetBaseRepository } from "../../repositories/scoresheet/ScoreSheetBaseRepository";
import { ScoreColumnRepository } from "../../repositories/scoresheet/ScoreColumnRepository";
import { ScoreRowRepository } from "../../repositories/scoresheet/ScoreRowRepository";
import { ScoreCellRepository } from "../../repositories/scoresheet/ScoreCellRepository";
import { StudentSheetQueryRepository } from "../../repositories/scoresheet/shared/StudentSheetQueryRepository";
import { ScoreDistributionRepository } from "../../repositories/scoresheet/ScoreDistributionRepository";
import type { AppRepositories } from "../repositories";

export function buildAcademicRepositories(repoDb: (name: string) => Db): Pick<
  AppRepositories,
  | "attendanceQueryRepo"
  | "sessionRepo"
  | "sheetVersionRepo"
  | "attendanceBaseRepo"
  | "attendanceStatsRepo"
  | "attendanceWeeklyTrendRepo"
  | "attendanceHeatmapRepo"
  | "formBaseRepo"
  | "formResponseRepo"
  | "formPublicRepo"
  | "formStudentRepo"
  | "sheetBaseRepo"
  | "columnRepo"
  | "rowRepo"
  | "cellRepo"
  | "studentSheetQueryRepo"
  | "scoreDistributionRepo"
> {
  return {
    attendanceQueryRepo: new AttendanceQueryService(repoDb("AttendanceQueryService")),
    sessionRepo: new SessionBaseRepository(repoDb("SessionBaseRepository")),
    sheetVersionRepo: new SheetVersionBaseRepository(repoDb("SheetVersionBaseRepository")),
    attendanceBaseRepo: new AttendanceBaseRepository(repoDb("AttendanceBaseRepository")),
    attendanceStatsRepo: new AttendanceStatisticsRepository(repoDb("AttendanceStatisticsRepository")),
    attendanceWeeklyTrendRepo: new AttendanceWeeklyTrendRepository(repoDb("AttendanceWeeklyTrendRepository")),
    attendanceHeatmapRepo: new AttendanceHeatmapRepository(repoDb("AttendanceHeatmapRepository")),
    formBaseRepo: new FormBaseRepository(repoDb("FormBaseRepository")),
    formResponseRepo: new FormResponseRepository(repoDb("FormResponseRepository")),
    formPublicRepo: new FormPublicRepository(repoDb("FormPublicRepository")),
    formStudentRepo: new FormStudentRepository(repoDb("FormStudentRepository")),
    sheetBaseRepo: new ScoreSheetBaseRepository(repoDb("ScoreSheetBaseRepository")),
    columnRepo: new ScoreColumnRepository(repoDb("ScoreColumnRepository")),
    rowRepo: new ScoreRowRepository(repoDb("ScoreRowRepository")),
    cellRepo: new ScoreCellRepository(repoDb("ScoreCellRepository")),
    studentSheetQueryRepo: new StudentSheetQueryRepository(repoDb("StudentSheetQueryRepository")),
    scoreDistributionRepo: new ScoreDistributionRepository(repoDb("ScoreDistributionRepository")),
  };
}
