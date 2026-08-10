import type { Result } from "../../../shared/result";
import type { PageResult } from "../../../shared/pagination";
import type { DataQualityException, DataQualityScope } from "../../models/DataQuality";
import type { DataQualityRemediationAction, DataQualityRemediationDetails, DataQualityRemediationItem, DataQualityRemediationRun, RemediationPreview } from "../../models/DataQualityRemediation";

export interface IDataQualityRemediationRepository {
  findException(scope: DataQualityScope, id: number): Promise<Result<DataQualityException | null>>;
  previewItem(scope: DataQualityScope, exception: DataQualityException, actionCode: DataQualityRemediationAction): Promise<Result<RemediationPreview | null>>;
  createDraft(input: { scope: DataQualityScope; createdBy: number; actionCode: DataQualityRemediationAction; ruleVersion: string; idempotencyKey: string; requestHash: string; previews: RemediationPreview[] }): Promise<Result<DataQualityRemediationDetails>>;
  list(scope: DataQualityScope, page: number, limit: number): Promise<Result<PageResult<DataQualityRemediationRun>>>;
  process(batchSize: number): Promise<Result<{ processed: number; runs: number }>>;
  getDetails(scope: DataQualityScope, runId: number): Promise<Result<DataQualityRemediationDetails | null>>;
  approve(scope: DataQualityScope, runId: number, actorId: number): Promise<Result<DataQualityRemediationDetails | null>>;
  apply(scope: DataQualityScope, runId: number, actorId: number): Promise<Result<DataQualityRemediationDetails | null>>;
  rollback(scope: DataQualityScope, runId: number, actorId: number): Promise<Result<DataQualityRemediationDetails | null>>;
}

export type DataQualityRemediationRepositoryRun = DataQualityRemediationRun;
export type DataQualityRemediationRepositoryItem = DataQualityRemediationItem;
