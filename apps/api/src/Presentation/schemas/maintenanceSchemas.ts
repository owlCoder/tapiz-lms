import { z } from "zod";

export const maintenanceStartBodySchema = z.object({
  durationMinutes: z.coerce.number().int().min(1).max(60),
});
