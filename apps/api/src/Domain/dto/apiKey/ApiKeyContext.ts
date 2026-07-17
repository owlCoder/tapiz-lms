import type { ApiKeyScope } from "../../models/ApiKey";

// Set by `authenticateApiKey` on `c.set("apiKeyContext", ...)`, parallel to JWT `user`.
export interface ApiKeyContext {
  apiKeyId: number;
  universityId: number | null;
  facultyId: number | null;
  scopes: ApiKeyScope[];
}
