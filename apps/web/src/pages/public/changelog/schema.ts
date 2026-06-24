import { z } from "zod";

export const releaseSchema = z.object({
  version: z.string(),
  date: z.string(),
  tag: z.string(),
  changes: z.array(z.object({
    type: z.enum(["new", "improved", "fix"]),
    key: z.string(),
  })),
});

export const releasesSchema = z.array(releaseSchema);
