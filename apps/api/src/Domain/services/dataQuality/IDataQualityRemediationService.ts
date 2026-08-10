import type { Result } from "../../../shared/result";
import type { DataQualityException, DataQualityScope } from "../../models/DataQuality";
import type { DataQualityRemediationCreateInput, DataQualityRemediationDetails, RemediationPreview } from "../../models/DataQualityRemediation";
import type { PageResult } from "../../../shared/pagination";

export interface IDataQualityRemediationService {
  preview(actorId: number, actorRole: string, input: DataQualityRemediationCreateInput): Promise<Result<DataQualityRemediationDetails>>;
  approve(actorId: number, actorRole: string, scope: DataQualityScope, runId: number): Promise<Result<DataQualityRemediationDetails>>;
  apply(actorId: number, actorRole: string, scope: DataQualityScope, runId: number): Promise<Result<DataQualityRemediationDetails>>;
  rollback(actorId: number, actorRole: string, scope: DataQualityScope, runId: number): Promise<Result<DataQualityRemediationDetails>>;
  get(scope: DataQualityScope, runId: number): Promise<Result<DataQualityRemediationDetails>>;
  list(scope: DataQualityScope, page: number, limit: number): Promise<Result<PageResult<DataQualityRemediationDetails["run"]>>>;
  options(scope: DataQualityScope, exceptionId: number): Promise<Result<{ exception: DataQualityException; options: RemediationPreview[] }>>;
  process(batchSize: number): Promise<Result<{ processed: number; runs: number }>>;
}
