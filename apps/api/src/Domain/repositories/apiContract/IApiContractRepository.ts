import type { Result } from "../../../shared/result";
import type { ApiChangeSubscription, ApiContractChange, ApiContractVersion } from "../../models/ApiContractVersion";
import type { ApiContractChangeInput, ApiContractScope, ApiContractVersionInput, ApiContractVersionPatch, ApiContractSubscriptionInput } from "../../services/apiContract/IApiContractService";

export interface ApiKeyBinding { id: number; name: string; keyPrefix: string; universityId: number | null; facultyId: number | null; }

export interface IApiContractRepository {
  listVersions(): Promise<Result<ApiContractVersion[]>>;
  findVersion(id: number): Promise<Result<ApiContractVersion | null>>;
  createVersion(actorId: number, input: ApiContractVersionInput, dates: { releaseAt: Date; deprecationAt: Date | null; sunsetAt: Date | null }): Promise<Result<ApiContractVersion>>;
  updateVersion(actorId: number, id: number, input: ApiContractVersionPatch, dates: { releaseAt?: Date; deprecationAt?: Date | null; sunsetAt?: Date | null }): Promise<Result<ApiContractVersion | null>>;
  createChange(versionId: number, input: ApiContractChangeInput): Promise<Result<ApiContractChange>>;
  listChanges(versionId: number): Promise<Result<ApiContractChange[]>>;
  listSubscriptions(scope: ApiContractScope): Promise<Result<ApiChangeSubscription[]>>;
  findApiKeyBinding(id: number): Promise<Result<ApiKeyBinding | null>>;
  upsertSubscription(scope: ApiContractScope, input: ApiContractSubscriptionInput): Promise<Result<ApiChangeSubscription | null>>;
}
