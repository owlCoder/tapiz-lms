import { z } from "zod";

export const coursePreviewTargetTypeSchema = z.enum(["student", "group", "direction"]);
export const coursePreviewStatusSchema = z.enum(["visible", "locked", "scheduled", "expired", "hidden", "mixed"]);
export const coursePreviewReasonSchema = z.enum([
  "published",
  "draft",
  "opens_later",
  "window_active",
  "window_closed",
  "upload_not_open",
  "upload_closed",
  "always_visible",
  "varies_by_student",
]);

export const coursePreviewViewerOptionsSchema = z.object({
  students: z.array(z.object({
    id: z.int(),
    label: z.string(),
    group: z.int().nullable(),
    direction: z.string(),
  })),
  groups: z.array(z.int()),
  directions: z.array(z.object({ value: z.string(), label: z.string() })),
});

export const coursePreviewResultSchema = z.object({
  subject: z.object({ id: z.int(), name: z.string(), code: z.string(), academicYear: z.string() }),
  asOf: z.string(),
  target: z.object({ type: coursePreviewTargetTypeSchema, label: z.string(), studentCount: z.int() }),
  summary: z.object({
    visible: z.int(),
    locked: z.int(),
    scheduled: z.int(),
    expired: z.int(),
    hidden: z.int(),
    mixed: z.int(),
  }),
  items: z.array(z.object({
    kind: z.enum(["material", "quiz", "activity", "syllabus"]),
    id: z.int(),
    title: z.string(),
    status: coursePreviewStatusSchema,
    reason: coursePreviewReasonSchema,
    availableFrom: z.string().nullable(),
    availableUntil: z.string().nullable(),
    affectedStudentCount: z.int(),
    linkedVisibleCount: z.int().nullable(),
    linkedHiddenCount: z.int().nullable(),
  })),
});
