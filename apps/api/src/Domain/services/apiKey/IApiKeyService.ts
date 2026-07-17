import type { Result } from "../../../shared/result";
import type { ApiKey, ApiKeyScope } from "../../models/ApiKey";
import type { ApiKeyContext } from "../../dto/apiKey/ApiKeyContext";
import type { CreateApiKeyDto } from "../../dto/apiKey/CreateApiKeyDto";

export interface CreatedApiKey {
  apiKey: ApiKey;
  plaintextKey: string;
}

export interface IApiKeyService {
  list(actor: { universityId?: number; facultyId?: number }): Promise<Result<ApiKey[]>>;
  create(createdBy: number, dto: CreateApiKeyDto): Promise<Result<CreatedApiKey>>;
  /** `scope` restricts revoke to a key bound to that exact university/faculty — pass it for
   *  faculty_manager callers so they can't revoke another institution's key by guessing an id. */
  revoke(id: number, scope?: { universityId?: number; facultyId?: number }): Promise<Result<ApiKey>>;
  /** Verifies a presented plaintext key; returns its scoped context on success. Also touches lastUsedAt. */
  verify(plaintextKey: string): Promise<Result<ApiKeyContext>>;
  hasScope(context: ApiKeyContext, scope: ApiKeyScope): boolean;
}
