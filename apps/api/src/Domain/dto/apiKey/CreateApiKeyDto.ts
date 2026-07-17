import type { ApiKeyScope } from "../../models/ApiKey";

export interface CreateApiKeyDto {
  name: string;
  universityId?: number;
  facultyId?: number;
  scopes: ApiKeyScope[];
}
