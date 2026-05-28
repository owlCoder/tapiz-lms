import { IAttendanceStatisticsService } from "../../../Domain/services/attendance/IAttendanceStatisticsService";
import { IAttendanceStatisticsRepository } from "../../../Domain/repositories/attendance/IAttendanceStatisticsRepository";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { AttendanceStats, AttendanceMatrix } from "../../../Domain/dto/attendance/AttendanceStats";
import { StudentStatsRow } from "../../../Domain/dto/attendance/StudentStatsRow";
import { Result, Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { PageQuery, PageResult } from "../../../shared/pagination";

export class AttendanceStatisticsService implements IAttendanceStatisticsService {
  constructor(
    private statsRepo: IAttendanceStatisticsRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  async getStatsBySubject(subjectId: number, assistantId: number): Promise<Result<AttendanceStats>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!access.ok) return access;
    if (!access.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.statsRepo.getStatsBySubject(subjectId);
  }

  async getMatrixBySubject(subjectId: number, assistantId: number): Promise<Result<AttendanceMatrix>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!access.ok) return access;
    if (!access.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.statsRepo.getMatrixBySubject(subjectId);
  }

  async getStudentStatsPaged(subjectId: number, query: PageQuery, search: string | undefined, sortKey: string, sortDir: "asc" | "desc", absenceThreshold: number, assistantId: number): Promise<Result<PageResult<StudentStatsRow>>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!access.ok) return access;
    if (!access.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.statsRepo.getStudentStatsPaged(subjectId, query, search, sortKey, sortDir, absenceThreshold);
  }
}