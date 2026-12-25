import { z } from "zod";

export const releaseHighlightSchema = z.object({
  image: z.string(),
  titleKey: z.string(),
  descriptionKey: z.string(),
});

/**
 * Changelog data historically used `fix`, but one release was published with `fixed`.
 * Normalise that legacy spelling at the boundary so a harmless content typo cannot make the
 * entire public changelog fail validation and render as empty.
 */
const changeTypeSchema = z
  .enum(["new", "improved", "fix", "fixed"])
  .transform((type): "new" | "improved" | "fix" => type === "fixed" ? "fix" : type);

export const releaseSchema = z.object({
  version: z.string(),
  date: z.string(),
  tag: z.string(),
  changes: z.array(z.object({
    type: changeTypeSchema,
    key: z.string(),
  })),
  highlights: z.array(releaseHighlightSchema).optional(),
  expiryDays: z.number().optional(),
});

export const releasesSchema = z.array(releaseSchema);
