import type { ActivityLogRepository, ActivityLogDto, LogEntryInput } from "../../../Infrastructure/repositories/activityLog/ActivityLogRepository";
import type { Result } from "../../../shared/result";

export class ActivityLogService {
  constructor(private readonly repo: ActivityLogRepository) {}

  log(entry: LogEntryInput): Promise<void> {
    return this.repo.log(entry);
  }

  getByAssistant(assistantId: number, days?: number): Promise<Result<ActivityLogDto[]>> {
    return this.repo.getByAssistant(assistantId, days);
  }

  getByFaculty(facultyId: number, days?: number): Promise<Result<ActivityLogDto[]>> {
    return this.repo.getByFaculty(facultyId, days);
  }

  getBySubject(subjectId: number, days?: number): Promise<Result<ActivityLogDto[]>> {
    return this.repo.getBySubject(subjectId, days);
  }
}
