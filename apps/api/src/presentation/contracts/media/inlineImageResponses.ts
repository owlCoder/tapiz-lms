import { z } from "zod";

/** Subject-scoped reusable image metadata shared by the Docs and Decks editor libraries. */
export const inlineImageLibrarySchema = z.array(z.object({
  fileId: z.string().uuid(),
  name: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  createdAt: z.string(),
}));

export const mediaLibraryDeleteResultSchema = z.object({ ok: z.literal(true) });
