import { z } from "zod";

export const activityLogQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(30).optional().default(7),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(5),
});
