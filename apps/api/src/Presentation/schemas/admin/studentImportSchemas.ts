import { z } from "zod";

/**
 * Raw CSV text. Capped well above the row limit the service enforces — this bound exists to reject
 * an obviously oversized upload before it is parsed, not to express the real limit.
 */
export const studentImportSchema = z.object({
  csv: z.string().min(1).max(512_000),
});
