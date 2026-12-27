import { z } from "zod";

const scanPayloadSchema = z.object({
  sessionId: z.coerce.number().int().positive(),
  token: z.string().min(1),
});

/** The attendance code inside a scanned text, or null for any other QR (a poster, a link). */
export function parseScanPayload(raw: string) {
  try {
    const parsed = scanPayloadSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
