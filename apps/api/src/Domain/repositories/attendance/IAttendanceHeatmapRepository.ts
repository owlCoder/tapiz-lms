import { Result } from "../../../shared/result";
import { AttendanceHeatmap } from "../../dto/attendance/AttendanceHeatmap";

export interface IAttendanceHeatmapRepository {
  getHeatmap(subjectId: number, minSessions: number): Promise<Result<AttendanceHeatmap>>;
}
