import { z } from "zod";
export const releaseCalendarEntryResponseSchema = z.object({ id: z.int(), contentType: z.enum(["material", "post", "form", "quiz", "practical", "document", "deck"]), contentId: z.int(), subjectId: z.int(), title: z.string(), releaseAt: z.string(), createdByUserId: z.int(), updatedByUserId: z.int(), createdAt: z.string(), updatedAt: z.string() });
export const releaseCalendarResponseSchema = z.array(releaseCalendarEntryResponseSchema);
export const releaseContentOptionResponseSchema = z.object({ contentType: z.enum(["material", "post", "form", "quiz", "practical", "document", "deck"]), contentId: z.int(), subjectId: z.int(), title: z.string() });
export const releaseContentCatalogResponseSchema = z.array(releaseContentOptionResponseSchema);
