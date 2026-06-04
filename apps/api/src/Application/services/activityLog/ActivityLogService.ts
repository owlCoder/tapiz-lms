import type { ActivityLogRepository, ActivityLogDto, LogEntryInput } from "../../../Infrastructure/repositories/activityLog/ActivityLogRepository";
import type { Result } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";

export class ActivityLogService {
  constructor(private readonly repo: ActivityLogRepository) {}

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
