import { IAttendanceStatisticsService } from "../../../Domain/services/attendance/IAttendanceStatisticsService";
import { IAttendanceStatisticsRepository } from "../../../Domain/repositories/attendance/IAttendanceStatisticsRepository";
import { IAttendanceWeeklyTrendRepository } from "../../../Domain/repositories/attendance/IAttendanceWeeklyTrendRepository";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { AttendanceStats, AttendanceMatrix } from "../../../Domain/dto/attendance/AttendanceStats";
import { AttendanceWeeklyTrend } from "../../../Domain/dto/attendance/AttendanceWeeklyTrend";
import { StudentStatsRow } from "../../../Domain/dto/attendance/StudentStatsRow";
import { Result, ErrCode, Ok, Err, resultErrorMessage } from "../../../shared/result";
import { MessageCode, ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { getOrSet } from "../../../Infrastructure/cache/cacheHelper";
import type { ILogger } from "../../../Domain/ports/ILogger";

const WEEKLY_TREND_CACHE_TTL_SECONDS = 5 * 60; // 5 minutes

export class AttendanceStatisticsService implements IAttendanceStatisticsService {
  constructor(
    private statsRepo: IAttendanceStatisticsRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly weeklyTrendRepo: IAttendanceWeeklyTrendRepository,
    private readonly logger: ILogger,
  ) {}

  async getStatsBySubject(subjectId: number, assistantId: number): Promise<Result<AttendanceStats>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!access.ok) return access;
    if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    return this.statsRepo.getStatsBySubject(subjectId);
  }

  async getMatrixBySubject(subjectId: number, assistantId: number): Promise<Result<AttendanceMatrix>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!access.ok) return access;
    if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    return this.statsRepo.getMatrixBySubject(subjectId);
  }

  async getStudentStatsPaged(subjectId: number, query: PageQuery, search: string | undefined, sortKey: string, sortDir: "asc" | "desc", absenceThreshold: number, assistantId: number): Promise<Result<PageResult<StudentStatsRow>>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!access.ok) return access;
    if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    return this.statsRepo.getStudentStatsPaged(subjectId, query, search, sortKey, sortDir, absenceThreshold);
  }

  async getWeeklyTrend(subjectId: number, assistantId: number): Promise<Result<AttendanceWeeklyTrend>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!access.ok) return access;
    if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);

    // Not assistant-scoped: the underlying trend is identical for any assistant with access to
    // this subject, so keying by subject avoids duplicate cache entries. Access is still checked
    // above, before this cache read, on every request.
    const key = `attendance-trend:${subjectId}`;
    try {
      const trend = await getOrSet<AttendanceWeeklyTrend>(key, WEEKLY_TREND_CACHE_TTL_SECONDS, async () => {
        const result = await this.weeklyTrendRepo.getWeeklyTrend(subjectId);
        if (!result.ok) throw new Error(resultErrorMessage(result.error));
        return result.value;
      });
      return Ok(trend);
    } catch (e) {
      this.logger.error("[AttendanceStatisticsService.getWeeklyTrend] failed", { subjectId, error: e });
      return Err("Greška pri učitavanju nedeljnog trenda prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}