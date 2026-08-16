import { z } from "zod";

const containerId = z.coerce.number().int().positive();

/** Shared params for Docs/Decks media-library item operations. */
export const inlineImageFileParamSchema = z.object({
  id: containerId,
  fileId: z.string().uuid(),
});
