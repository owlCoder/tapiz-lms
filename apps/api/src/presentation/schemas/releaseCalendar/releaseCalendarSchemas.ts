import { z } from "zod";
export const releaseContentTypeSchema = z.enum(["material", "post", "form", "quiz", "practical", "document", "deck"]);
export const releaseCalendarQuerySchema = z.object({ startsAt: z.string().datetime({ offset: true }), endsAt: z.string().datetime({ offset: true }), subjectId: z.coerce.number().int().positive().optional() });
export const releaseContentCatalogQuerySchema = z.object({ subjectId: z.coerce.number().int().positive() });
export const releaseScheduleSchema = z.object({ contentType: releaseContentTypeSchema, contentId: z.coerce.number().int().positive(), subjectId: z.coerce.number().int().positive(), title: z.string().trim().min(1).max(300), releaseAt: z.string().datetime({ offset: true }) });
export const releaseIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
