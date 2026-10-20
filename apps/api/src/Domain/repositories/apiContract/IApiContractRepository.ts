import type { Result } from "../../../shared/result";
import type { ApiContractChange, ApiContractVersion } from "../../models/ApiContractVersion";

export interface IApiContractRepository {
  listVersions(): Promise<Result<ApiContractVersion[]>>;
  listChanges(versionId: number): Promise<Result<ApiContractChange[]>>;
}
