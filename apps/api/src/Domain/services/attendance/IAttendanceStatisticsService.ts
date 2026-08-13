import { Result } from "../../../shared/result";
import { AttendanceStats, AttendanceMatrix } from "../../dto/attendance/AttendanceStats";
import { AttendanceWeeklyTrend } from "../../dto/attendance/AttendanceWeeklyTrend";
import { AttendanceHeatmap } from "../../dto/attendance/AttendanceHeatmap";
import { StudentStatsRow } from "../../dto/attendance/StudentStatsRow";
import { PageQuery, PageResult } from "../../../shared/pagination";

export interface StudentStatsPagedInput {
  subjectId: number;
  query: PageQuery;
  search: string | undefined;
  sortKey: string;
  sortDir: "asc" | "desc";
  absenceThreshold: number;
  assistantId: number;
}

export interface IAttendanceStatisticsService {
  getStatsBySubject(subjectId: number, assistantId: number): Promise<Result<AttendanceStats>>;
  getMatrixBySubject(subjectId: number, assistantId: number): Promise<Result<AttendanceMatrix>>;
  getStudentStatsPaged(input: StudentStatsPagedInput): Promise<Result<PageResult<StudentStatsRow>>>;
  getWeeklyTrend(subjectId: number, assistantId: number): Promise<Result<AttendanceWeeklyTrend>>;
  getHeatmap(subjectId: number, assistantId: number, minSessions: number): Promise<Result<AttendanceHeatmap>>;
}
