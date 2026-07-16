import { Result } from "../../../shared/result";
import { AttendanceWeeklyTrend } from "../../dto/attendance/AttendanceWeeklyTrend";

export interface IAttendanceWeeklyTrendRepository {
  getWeeklyTrend(subjectId: number): Promise<Result<AttendanceWeeklyTrend>>;
}
