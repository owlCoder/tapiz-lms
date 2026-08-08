import { z } from "zod";
import { notificationCategories, notificationChannels, notificationTargetTypes } from "../../../Domain/models/Notification";

const notificationTypeSchema = z.enum(["ABSENCE_WARNING", "THRESHOLD_EXCEEDED", "INFO"]);
const notificationTargetSchema = z.object({ type: z.enum(notificationTargetTypes), id: z.number().int() });

/** Mirrors `Domain/models/Subject.ts`'s DB-column fields as attached by `rowToNotification`. */
const notificationSubjectSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  code: z.string(),
  academicYear: z.string(),
  sortOrder: z.number().int(),
  absenceThreshold: z.number().int(),
  sessionTypeLimits: z.record(z.string(), z.int()),
  isActive: z.boolean(),
  allowSelfEnrollment: z.boolean(),
  smer: z.string(),
  createdAt: z.string(),
  assistant_id: z.number().int(),
});

/** Mirrors `Domain/models/Notification.ts` (wire shape: `Date` fields serialize to ISO strings). */
export const notificationSchema = z.object({
  id: z.number().int(),
  subject: notificationSubjectSchema.optional(),
  assistantId: z.number().int().nullable().optional(),
  type: notificationTypeSchema,
  category: z.enum(notificationCategories),
  message: z.string(),
  isRead: z.boolean(),
  targetStudentId: z.number().int().nullable().optional(),
  target: notificationTargetSchema.nullable().optional(),
  createdAt: z.string(),
});

/** Mirrors the `PageResult<Notification>` shape returned by `findAllByStudentPaged`. */
export const notificationPageSchema = z.object({
  data: z.array(notificationSchema),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
  totalPages: z.number().int(),
});

/** Mirrors `GET /notifications/unread-count`'s `{ count }` body. */
export const unreadCountResultSchema = z.object({
  count: z.number().int(),
});

/** Mirrors the current `read-all`/`:id/read` handlers' `{ message }` body. */
export const notificationMessageResultSchema = z.object({
  message: z.string(),
});

/** Mirrors the current `POST /notifications/send` handler's `{ sent }` body. */
export const sendNotificationResultSchema = z.object({
  sent: z.number().int(),
});

/** Mirrors the snooze GET/PUT body (#86); `null` means not snoozed. */
export const notificationSnoozeResultSchema = z.object({
  snoozedUntil: z.string().nullable(),
});

export const notificationPreferencesResultSchema = z.object({
  preferences: z.array(z.object({
    category: z.enum(notificationCategories),
    channel: z.enum(notificationChannels),
    enabled: z.boolean(),
  })),
});
