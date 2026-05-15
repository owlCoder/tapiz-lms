import { Result } from "../../../core/Result";
import { AttendanceMatrix, AttendanceStats } from "../../dto/attendance/AttendanceStats";
import { StudentStatsRow } from "../../dto/attendance/StudentStatsRow";
import { PageQuery, PageResult } from "../../../core/pagination";

export interface IAttendanceStatisticsRepository {
  getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>>;
  getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>>;
  getStudentStatsPaged(subjectId: number, query: PageQuery, search: string | undefined, sortKey: string, sortDir: "asc" | "desc", absenceThreshold: number): Promise<Result<PageResult<StudentStatsRow>>>;
}