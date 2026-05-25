import { IAttendanceStatisticsService } from "../../../Domain/services/attendance/IAttendanceStatisticsService";
import { IAttendanceStatisticsRepository } from "../../../Domain/repositories/attendance/IAttendanceStatisticsRepository";
import { AttendanceStats, AttendanceMatrix } from "../../../Domain/dto/attendance/AttendanceStats";
import { StudentStatsRow } from "../../../Domain/dto/attendance/StudentStatsRow";
import { Result } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";

export class AttendanceStatisticsService implements IAttendanceStatisticsService {
  constructor(private statsRepo: IAttendanceStatisticsRepository) {}

  async getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>> {
    return this.statsRepo.getStatsBySubject(subjectId);
  }

  async getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>> {
    return this.statsRepo.getMatrixBySubject(subjectId);
  }

  async getStudentStatsPaged(subjectId: number, query: PageQuery, search: string | undefined, sortKey: string, sortDir: "asc" | "desc", absenceThreshold: number): Promise<Result<PageResult<StudentStatsRow>>> {
    return this.statsRepo.getStudentStatsPaged(subjectId, query, search, sortKey, sortDir, absenceThreshold);
  }
}