import { z } from "zod";

const id = z.coerce.number().int().positive();

export const notificationListQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
});

export const notificationIdParamSchema = z.object({
  id,
});

export const sendNotificationBodySchema = z.object({
  subjectId: id,
  message: z.string().trim().min(1),
  targetStudentId: id.optional(),
});
