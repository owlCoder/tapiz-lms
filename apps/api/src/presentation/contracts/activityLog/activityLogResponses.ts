import { z } from "zod";

const activityEntitySchema = z.enum(["post", "material", "quiz", "form", "session", "scoresheet", "practical"]);
const activityActionSchema = z.enum(["created", "updated", "deleted", "published", "unpublished", "locked", "graded", "submitted"]);

/** Mirrors `Domain/dto/activityLog/ActivityLogDto.ts` (wire shape: `Date` fields serialize to ISO strings). */
export const activityLogEntrySchema = z.object({
  id: z.number().int(),
  assistantId: z.number().int().nullable(),
  facultyId: z.number().int().nullable(),
  subjectId: z.number().int().nullable(),
  entity: activityEntitySchema,
  action: activityActionSchema,
  entityId: z.number().int().nullable(),
  entityTitle: z.string(),
  createdAt: z.string(),
});

/** Mirrors the `PageResult<ActivityLogDto>` shape returned by `getByAssistant`/`getByFaculty`. */
export const activityLogPageSchema = z.object({
  data: z.array(activityLogEntrySchema),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
  totalPages: z.number().int(),
});
