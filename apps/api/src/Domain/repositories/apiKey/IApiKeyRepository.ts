import type { Result } from "../../../shared/result";
import type { ApiKey } from "../../models/ApiKey";
import type { CreateApiKeyDto } from "../../dto/apiKey/CreateApiKeyDto";

export interface ApiKeyLookupRow {
  id: number;
  keyHash: string;
  universityId: number | null;
  facultyId: number | null;
  scopes: string[];
  revokedAt: Date | null;
}

export interface IApiKeyRepository {
  list(scope: { universityId?: number; facultyId?: number }): Promise<Result<ApiKey[]>>;
  findById(id: number): Promise<Result<ApiKey | null>>;
  findByPrefix(keyPrefix: string): Promise<Result<ApiKeyLookupRow | null>>;
  findByLegacyPrefix(keyPrefix: string): Promise<Result<ApiKeyLookupRow | null>>;
  create(createdBy: number, dto: CreateApiKeyDto, keyHash: string, keyPrefix: string): Promise<Result<ApiKey>>;
  revoke(id: number): Promise<Result<ApiKey | null>>;
  touchLastUsed(id: number): Promise<Result<void>>;
}
