import { z } from "zod";
import { API_KEY_SCOPES } from "../../../Domain/models/ApiKey";

const scopeSchema = z.enum(API_KEY_SCOPES);

/** Mirrors `Domain/models/ApiKey.ts` (wire shape: `Date` fields serialize to ISO strings). Never carries keyHash. */
export const apiKeySchema = z.object({
  id: z.number().int(),
  name: z.string(),
  keyPrefix: z.string(),
  universityId: z.number().int().nullable(),
  facultyId: z.number().int().nullable(),
  scopes: z.array(scopeSchema),
  createdBy: z.number().int(),
  createdAt: z.string(),
  lastUsedAt: z.string().nullable(),
  revokedAt: z.string().nullable(),
  requestCount: z.number().int(),
});

export const apiKeyListSchema = z.array(apiKeySchema);

/** Returned only from the create endpoint — the plaintext key is shown exactly once. */
export const apiKeyCreatedSchema = z.object({
  apiKey: apiKeySchema,
  plaintextKey: z.string(),
});
