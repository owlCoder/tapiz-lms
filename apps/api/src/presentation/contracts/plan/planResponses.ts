import { z } from "zod";

/** Mirrors `planRoutes.ts`'s current `GET /catalog` handler: `{ plans, features, limits }`. */
export const planCatalogResultSchema = z.object({
  plans: z.array(z.string()),
  features: z.array(z.string()),
  limits: z.record(
    z.string(),
    z.object({
      maxSubjects: z.number().int().nullable(),
      maxStorageBytes: z.number().int().nullable(),
      features: z.array(z.string()),
    }),
  ),
});
