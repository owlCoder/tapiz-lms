import { z } from "zod";

const id = z.coerce.number().int().positive();

const newsTypeSchema = z.enum(["maintenance", "news", "info"]);

export const createNewsSchema = z.object({
  title: z.string().min(3).max(220),
  summary: z.string().min(3).max(1000),
  contentMarkdown: z.string().min(1).max(2_000_000),
  type: newsTypeSchema,
  published: z.boolean().optional(),
});

export const updateNewsSchema = z.object({
  title: z.string().min(3).max(220).optional(),
  summary: z.string().min(3).max(1000).optional(),
  contentMarkdown: z.string().min(1).max(2_000_000).optional(),
  type: newsTypeSchema.optional(),
  published: z.boolean().optional(),
}).refine((v) => Object.keys(v).length > 0, {
  message: "Body ne sme biti prazan",
});

export const newsIdParamSchema = z.object({
  id,
});
