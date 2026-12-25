import type { PageResult } from "../../../shared/pagination";
import type { Result } from "../../../shared/result";
import type { DataQualityException, DataQualityExceptionFilters, DataQualityRun, DataQualityScope } from "../../models/DataQuality";

export interface DataQualityFindingInput {
  checkCode: string;
  entityType: string;
  entityId: number | null;
  fingerprint: string;
  severity: DataQualityException["severity"];
  details: Record<string, unknown>;
}

export interface DataQualityRunStart {
  run: DataQualityRun;
  created: boolean;
}

export interface IDataQualityRepository {
  findRunning(scope: DataQualityScope): Promise<Result<DataQualityRun | null>>;
  getOrCreateRun(actorId: number, scope: DataQualityScope): Promise<Result<DataQualityRunStart>>;
  finishRun(id: number, status: DataQualityRun["status"], summary: DataQualityRun["summary"], errorCode?: string | null): Promise<Result<DataQualityRun | null>>;
  listRuns(scope: DataQualityScope, page: number, limit: number): Promise<Result<PageResult<DataQualityRun>>>;
  scan(scope: DataQualityScope): Promise<Result<DataQualityFindingInput[]>>;
  persistRunResult(runId: number, scope: DataQualityScope, findings: DataQualityFindingInput[], summary: DataQualityRun["summary"]): Promise<Result<DataQualityRun | null>>;
  listExceptions(scope: DataQualityScope, filters: DataQualityExceptionFilters): Promise<Result<PageResult<DataQualityException>>>;
  findException(scope: DataQualityScope, id: number): Promise<Result<DataQualityException | null>>;
  updateException(scope: DataQualityScope, id: number, patch: { status: DataQualityException["status"]; assigneeId?: number | null; resolutionNote?: string | null; resolvedAt?: Date | null; resolvedBy?: number | null }): Promise<Result<DataQualityException | null>>;
}
