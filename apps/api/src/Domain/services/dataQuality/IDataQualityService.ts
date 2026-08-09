import type { PageResult } from "../../../shared/pagination";
import type { Result } from "../../../shared/result";
import type { DataQualityException, DataQualityExceptionFilters, DataQualityRun, DataQualityScope, DataQualityStatus } from "../../models/DataQuality";

export interface DataQualityExceptionPatch {
  status?: Exclude<DataQualityStatus, "open" | "stale">;
  assigneeId?: number | null;
  resolutionNote?: string | null;
}

export interface IDataQualityService {
  run(actorId: number, scope: DataQualityScope, actorRole?: string): Promise<Result<DataQualityRun>>;
  listRuns(scope: DataQualityScope, page: number, limit: number): Promise<Result<PageResult<DataQualityRun>>>;
  listExceptions(scope: DataQualityScope, filters: DataQualityExceptionFilters): Promise<Result<PageResult<DataQualityException>>>;
  getException(scope: DataQualityScope, id: number): Promise<Result<DataQualityException>>;
  updateException(actorId: number, scope: DataQualityScope, id: number, patch: DataQualityExceptionPatch, actorRole?: string): Promise<Result<DataQualityException>>;
  reopenException(actorId: number, scope: DataQualityScope, id: number, actorRole?: string): Promise<Result<DataQualityException>>;
}
