import type { Result } from "../../../shared/result";
import type { ApiChangeSubscription, ApiContractChange, ApiContractVersion, ApiChangeType, ApiContractStatus } from "../../models/ApiContractVersion";

export interface ApiContractVersionInput {
  slug: string;
  version: string;
  status: ApiContractStatus;
  releaseAt: string;
  deprecationAt?: string | null;
  sunsetAt?: string | null;
  migrationUrl?: string | null;
  notes?: string | null;
}

export interface ApiContractVersionPatch {
  status?: ApiContractStatus;
  releaseAt?: string;
  deprecationAt?: string | null;
  sunsetAt?: string | null;
  migrationUrl?: string | null;
  notes?: string | null;
}

export interface ApiContractChangeInput {
  path: string;
  field?: string | null;
  changeType: ApiChangeType;
  breaking: boolean;
  summary: string;
  migrationNotes?: string | null;
}

export interface ApiContractScope {
  universityId?: number;
  facultyId?: number;
}

export interface ApiContractSubscriptionInput {
  apiKeyId: number;
  channel: "in_app" | "email";
  active: boolean;
}

export interface IApiContractService {
  listVersions(): Promise<Result<ApiContractVersion[]>>;
  getVersion(id: number): Promise<Result<ApiContractVersion>>;
  createVersion(actorId: number, input: ApiContractVersionInput): Promise<Result<ApiContractVersion>>;
  updateVersion(actorId: number, id: number, input: ApiContractVersionPatch): Promise<Result<ApiContractVersion>>;
  addChange(actorId: number, versionId: number, input: ApiContractChangeInput): Promise<Result<ApiContractChange>>;
  listChanges(versionId: number): Promise<Result<ApiContractChange[]>>;
  changelog(): Promise<Result<Array<ApiContractVersion & { changes: ApiContractChange[] }>>>;
  listSubscriptions(scope: ApiContractScope): Promise<Result<ApiChangeSubscription[]>>;
  upsertSubscription(actorId: number, scope: ApiContractScope, input: ApiContractSubscriptionInput, actorRole?: string): Promise<Result<ApiChangeSubscription>>;
}
