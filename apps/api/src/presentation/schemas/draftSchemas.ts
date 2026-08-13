import { z } from "zod";

const entityTypeEnum = z.enum(["post", "material", "form"]);

export const saveDraftBodySchema = z.object({
  entityType: entityTypeEnum,
  entityId: z.number().int().positive().optional().nullable(),
  subjectId: z.number().int().positive().optional().nullable(),
  content: z.record(z.string(), z.unknown()),
});

export const entityIdQuerySchema = z.object({
  entityId: z.coerce.number().int().min(0).optional().default(0),
});
