import type { ActivityLogDto, LogEntryInput } from "../../../Domain/dto/activityLog/ActivityLogDto";
import type { IActivityLogRepository } from "../../../Domain/repositories/activityLog/IActivityLogRepository";
import type { IActivityLogService } from "../../../Domain/services/activityLog/IActivityLogService";
import type { Result } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";

export class ActivityLogService implements IActivityLogService {
  constructor(private readonly repo: IActivityLogRepository) {}

  log(entry: LogEntryInput): Promise<void> {
    return this.repo.log(entry);
  }

  getByAssistant(assistantId: number, days: number | undefined, query: PageQuery): Promise<Result<PageResult<ActivityLogDto>>> {
    return this.repo.getByAssistant(assistantId, days, query);
  }

  getByFaculty(facultyId: number, days: number | undefined, query: PageQuery): Promise<Result<PageResult<ActivityLogDto>>> {
    return this.repo.getByFaculty(facultyId, days, query);
  }

}
