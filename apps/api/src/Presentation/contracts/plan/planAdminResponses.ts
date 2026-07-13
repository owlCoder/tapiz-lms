import { z } from "zod";

/** Mirrors `Domain/repositories/plan/IPlanDefinitionRepository.ts`'s `PlanDefinition`. */
export const planDefinitionSchema = z.object({
  id: z.int(),
  name: z.string(),
  label: z.string(),
  features: z.array(z.string()),
  maxSubjects: z.int().nullable(),
  maxStorageBytes: z.int().nullable(),
  sortOrder: z.int(),
});

export const planDefinitionListSchema = z.array(planDefinitionSchema);
