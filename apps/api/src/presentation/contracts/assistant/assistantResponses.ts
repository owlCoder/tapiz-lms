import { z } from "zod";

/** Mirrors `IAssistantService.getAll()`'s `Pick<Assistant, "id"|"firstName"|"lastName"|"email">[]`. */
export const assistantSummarySchema = z.object({
  id: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
});

export const assistantListSchema = z.array(assistantSummarySchema);

/** Mirrors the legacy handler's `{ message: "Institucionalna veza ažurirana" }` body. */
export const updateInstitutionResultSchema = z.object({
  message: z.string(),
});
