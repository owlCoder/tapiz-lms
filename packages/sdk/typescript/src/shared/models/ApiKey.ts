export type ApiKeyScope = "grades:read" | "students:read" | "attendance:read";

export interface ApiKey {
  id: number;
  name: string;
  keyPrefix: string;
  universityId: number | null;
  facultyId: number | null;
  scopes: ApiKeyScope[];
  createdBy: number;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  requestCount: number;
}

export interface CreatedApiKey {
  apiKey: ApiKey;
  plaintextKey: string;
}
