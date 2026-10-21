import { z } from "zod";
import { MAX_PINNED_PAGES } from "../../../Domain/models/Personalization";

/** Mirrors the web app's dashboard layout bounds (`features/personalization/dashboardLayout.ts`). */
export const homeLayoutSchema = z.object({
  order: z.array(z.string().min(1).max(60)).max(40),
  hidden: z.array(z.string().min(1).max(60)).max(40),
  shortcuts: z.array(z.string().min(1).max(200)).max(30).nullable(),
});

export const pinnedPagesSchema = z.array(z.string().min(1).max(200)).max(MAX_PINNED_PAGES);

export const personalizationSchema = z.object({
  pinnedPages: pinnedPagesSchema.nullable(),
  homeLayout: homeLayoutSchema.nullable(),
});

/** Partial update: omit a field to keep it, send `null` to reset it to the design. */
export const updatePersonalizationBodySchema = personalizationSchema.partial();
