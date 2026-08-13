import { z } from "zod";
import { MAX_BULK_EXPORT_ITEMS } from "../../../Application/services/transfer/tapizArchive";

/**
 * Bulk archive export (proposal #181). Shared by documents and decks, so it lives here rather than
 * in either domain's schema file.
 *
 * The cap lives with the archive format so both domains enforce one number. Duplicate ids are
 * rejected outright: silently de-duplicating would make the returned ZIP quietly disagree with what
 * the caller asked for.
 */
export const bulkArchiveSchema = z.object({
  ids: z.array(z.number().int().positive())
    .min(1)
    .max(MAX_BULK_EXPORT_ITEMS)
    .refine((ids) => new Set(ids).size === ids.length, { message: "Duplirani identifikatori" }),
});
