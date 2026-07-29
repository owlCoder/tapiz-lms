import { z } from "zod";

/**
 * Blank sign-in sheet, printed *before* a session and filled in by hand.
 *
 * Distinct from `attendances.schema.ts`, which reports what was already scanned. This one carries
 * no attendance data at all — only the enrolled roster — because its purpose is to be the fallback
 * when QR scanning is unavailable (no signal, dead phone, projector down).
 */
export const RosterBodySchema = z.object({
  subject: z.object({
    name: z.string().max(200),
    code: z.string().max(50),
  }),
  /** Printed in the header so the sheet can be filed against the right session. */
  session: z.object({
    sessionNumber: z.number().optional(),
    sessionType: z.string().max(50).optional(),
    /** ISO date; when absent the header shows a blank rule to write the date on. */
    heldAt: z.string().max(50).optional(),
  }).optional(),
  students: z.array(z.object({
    lastName: z.string().max(100).optional(),
    firstName: z.string().max(100).optional(),
    smer: z.string().max(200).optional(),
    // The API sends these as numbers; accept either and render as-is (mirrors attendances.schema).
    indexNumber: z.union([z.string().max(50), z.number()]).optional(),
    enrollmentYear: z.union([z.string().max(20), z.number()]).optional(),
  })).max(5000),
  /**
   * Blank rows appended after the roster, for students who show up but are not on the list
   * (transfers, re-takers). Capped so a typo cannot generate hundreds of pages.
   */
  blankRows: z.number().int().min(0).max(50).optional(),
});

export type RosterBody = z.infer<typeof RosterBodySchema>;
