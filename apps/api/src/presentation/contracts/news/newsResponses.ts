import { z } from "zod";

const newsTypeSchema = z.enum(["maintenance", "news", "info"]);

/** Mirrors `Domain/models/NewsPost.ts` (wire shape: `Date` fields serialize to ISO strings). */
export const newsPostSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  summary: z.string(),
  contentMarkdown: z.string(),
  type: newsTypeSchema,
  published: z.boolean(),
  authorId: z.number().int().nullable(),
  authorRole: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  publishedAt: z.string().nullable(),
});

/** Mirrors the current `r.delete("/:id", ...)` handler's `{ ok: true }` body. */
export const newsDeleteResultSchema = z.object({
  ok: z.literal(true),
});
