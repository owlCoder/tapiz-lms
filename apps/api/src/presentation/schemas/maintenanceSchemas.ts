import { z } from "zod";

export const maintenanceStartBodySchema = z.object({
  durationMinutes: z.coerce.number().int().min(1).max(60),
});

export const maintenanceScheduleBodySchema = z.object({
  scheduledStartAt: z.coerce.number().int().positive(),
  scheduledDurationMinutes: z.coerce.number().int().min(1).max(60),
  message: z.string().max(280).nullable().optional(),
});
