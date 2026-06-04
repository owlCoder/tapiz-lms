import type { ActivityLogDto, LogEntryInput } from "../../dto/activityLog/ActivityLogDto";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { Result } from "../../../shared/result";

export interface IActivityLogRepository {
  log(entry: LogEntryInput): Promise<void>;
  getByAssistant(assistantId: number, days: number | undefined, query: PageQuery): Promise<Result<PageResult<ActivityLogDto>>>;
  getByFaculty(facultyId: number, days: number | undefined, query: PageQuery): Promise<Result<PageResult<ActivityLogDto>>>;
}
