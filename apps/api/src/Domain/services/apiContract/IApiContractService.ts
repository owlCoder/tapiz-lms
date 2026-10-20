import type { Result } from "../../../shared/result";
import type { ApiContractChange, ApiContractVersion } from "../../models/ApiContractVersion";

/** Read-only access to the public integration changelog. Lifecycle management was retired. */
export interface IApiContractService {
  changelog(): Promise<Result<Array<ApiContractVersion & { changes: ApiContractChange[] }>>>;
}
