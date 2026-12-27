import type { ApiKeyScope } from "@tapizlabs/sdk/api-keys";

export const ALL_SCOPES: ApiKeyScope[] = ["grades:read", "students:read", "attendance:read"];

/** The `/integrations/v1/*` endpoint each scope unlocks; null while a scope has no endpoint yet. */
export const SCOPE_ENDPOINTS: Record<ApiKeyScope, { method: string; path: string; params: string } | null> = {
  "grades:read": { method: "GET", path: "/integrations/v1/grades", params: "?subjectId=<id>&studentId=<id>" },
  "students:read": { method: "GET", path: "/integrations/v1/students", params: "?subjectId=<id>" },
  "attendance:read": null,
};
