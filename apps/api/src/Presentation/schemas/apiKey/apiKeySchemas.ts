import { z } from "zod";
import { API_KEY_SCOPES } from "../../../Domain/models/ApiKey";

const id = z.coerce.number().int().positive();

const scopeSchema = z.enum(API_KEY_SCOPES);

export const createApiKeySchema = z.object({
  name: z.string().min(1).max(150),
  universityId: z.number().int().positive().optional(),
  facultyId: z.number().int().positive().optional(),
  scopes: z.array(scopeSchema).min(1),
}).refine((v) => Boolean(v.universityId) !== Boolean(v.facultyId), {
  message: "Exactly one of universityId/facultyId must be set",
});

export const apiKeyIdParamSchema = z.object({
  id,
});

export const apiKeyListQuerySchema = z.object({
  universityId: z.coerce.number().int().positive().optional(),
  facultyId: z.coerce.number().int().positive().optional(),
});
