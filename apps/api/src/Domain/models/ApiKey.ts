export const API_KEY_SCOPES = ["grades:read", "students:read", "attendance:read"] as const;
export type ApiKeyScope = (typeof API_KEY_SCOPES)[number];

export type ApiKeyBoundType = "university" | "faculty";

// Safe-to-return shape — never carries keyHash. Plaintext key is returned only once,
// from ApiKeyService.create, as a separate sibling field alongside this model.
export class ApiKey {
  id!: number;
  name!: string;
  keyPrefix!: string;
  universityId!: number | null;
  facultyId!: number | null;
  scopes!: ApiKeyScope[];
  createdBy!: number;
  createdAt!: Date;
  lastUsedAt!: Date | null;
  revokedAt!: Date | null;
  requestCount!: number;
}
