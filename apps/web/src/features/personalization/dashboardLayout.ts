import { z } from "zod";

/**
 * The home layout an account may still carry. No page edits it any more; the shape is kept so the
 * stored value passes validation next to the pinned pages.
 */
export const dashboardLayoutSchema = z.object({
  order: z.array(z.string().max(60)).max(40).default([]),
  hidden: z.array(z.string().max(60)).max(40).default([]),
  shortcuts: z.array(z.string().max(200)).max(30).nullable().default(null),
});
