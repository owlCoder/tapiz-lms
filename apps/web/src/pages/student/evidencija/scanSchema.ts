import { z } from "zod";

export const qrScanPayloadSchema = z.object({
  sessionId: z.coerce.number().int().positive(),
  token: z.string().min(1),
});
