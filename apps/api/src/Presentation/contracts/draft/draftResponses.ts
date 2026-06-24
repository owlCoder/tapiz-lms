import { z } from "zod";

/** Mirrors `Domain/dto/draft/DraftDto.ts` (wire shape: `Date` fields serialize to ISO strings). */
export const draftSchema = z.object({
  id: z.number().int(),
  entityType: z.string(),
  entityId: z.number().int().nullable(),
  assistantId: z.number().int(),
  subjectId: z.number().int().nullable(),
  content: z.record(z.string(), z.unknown()),
  updatedAt: z.string(),
  expiresAt: z.string(),
});

export const draftListResultSchema = z.array(draftSchema);

/** `GET /drafts/:entityType` returns `null` when no draft exists for the entity. */
export const draftOrNullSchema = draftSchema.nullable();

/** Mirrors `DELETE /drafts/:entityType`'s `{ message: string }` body. */
export const draftDeleteResultSchema = z.object({
  message: z.string(),
});
