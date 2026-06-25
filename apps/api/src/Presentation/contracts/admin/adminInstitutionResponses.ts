import { z } from "zod";

/** Mirrors the legacy handlers' `{ message: string }` bodies (create/update/delete confirmations and the deprecated-license 410). */
export const adminInstitutionMessageResultSchema = z.object({
  message: z.string(),
});
