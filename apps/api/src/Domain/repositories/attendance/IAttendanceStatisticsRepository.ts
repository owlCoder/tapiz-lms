import { Result } from "../../../core/Result";
import { AttendanceMatrix, AttendanceStats } from "../../dto/attendance/AttendanceStats";

export interface IAttendanceStatisticsRepository {
  getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>>;
  getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>>;
}