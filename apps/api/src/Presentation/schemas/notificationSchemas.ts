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

/**
 * Snooze the unread badge (#86). `snoozedUntil: null` clears it. Capped at 30 days so a
 * forgotten snooze can't mute a student's notifications for a whole academic year.
 */
export const setNotificationSnoozeBodySchema = z.object({
  snoozedUntil: z.iso.datetime({ offset: true }).nullable(),
});
