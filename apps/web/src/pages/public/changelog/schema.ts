import { z } from "zod";

export const releaseHighlightSchema = z.object({
  image: z.string(),
  titleKey: z.string(),
  descriptionKey: z.string(),
});

export const releaseSchema = z.object({
  version: z.string(),
  date: z.string(),
  tag: z.string(),
  changes: z.array(z.object({
    type: z.enum(["new", "improved", "fix"]),
    key: z.string(),
  })),
  highlights: z.array(releaseHighlightSchema).optional(),
  expiryDays: z.number().optional(),
});

export const releasesSchema = z.array(releaseSchema);
