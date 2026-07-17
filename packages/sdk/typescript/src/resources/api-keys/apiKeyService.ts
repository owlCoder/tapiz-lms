import type { ApiKey, ApiKeyScope, CreatedApiKey } from "../../shared/models/ApiKey";
import { apiKeyApi } from "../../client/generatedApi";

export interface CreateApiKeyPayload {
  name: string;
  universityId?: number;
  facultyId?: number;
  scopes: ApiKeyScope[];
}

export const apiKeyService = {
  async list(filter?: { universityId?: number; facultyId?: number }): Promise<ApiKey[]> {
    const res = await apiKeyApi.apiKeyList(filter?.universityId, filter?.facultyId);
    return res.data as ApiKey[];
  },

  async create(input: CreateApiKeyPayload): Promise<CreatedApiKey> {
    const res = await apiKeyApi.apiKeyCreate(input);
    return res.data as CreatedApiKey;
  },

  async revoke(id: number): Promise<ApiKey> {
    const res = await apiKeyApi.apiKeyRevoke(id);
    return res.data as ApiKey;
  },
};
