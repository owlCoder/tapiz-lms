import { IAttendanceStatisticsService } from "../../../Domain/services/attendance/IAttendanceStatisticsService";
import { IAttendanceStatisticsRepository } from "../../../Domain/repositories/attendance/IAttendanceStatisticsRepository";
import { AttendanceStats, AttendanceMatrix } from "../../../Domain/dto/attendance/AttendanceStats";
import { Result } from "../../../core/Result";

export class AttendanceStatisticsService implements IAttendanceStatisticsService {
  constructor(private statsRepo: IAttendanceStatisticsRepository) {}

  async getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>> {
    return this.statsRepo.getStatsBySubject(subjectId);
  }

  async getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>> {
    return this.statsRepo.getMatrixBySubject(subjectId);
  }
}