import { z } from "zod";

const id = z.coerce.number().int().positive();

export const createScoresheetVersionBodySchema = z.object({
  sheetId: id,
  label: z.string().trim().min(1),
  snapshot: z.record(z.string(), z.unknown()),
});

export const scoresheetVersionQuerySchema = z.object({
  sheetId: id,
});

export const scoresheetVersionIdParamSchema = z.object({
  id,
});
