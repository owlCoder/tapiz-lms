import { z } from "zod";
import { CONTENT_TYPES } from "../../../Domain/models/ContentLibrary";

const id = z.coerce.number().int().positive();
const contentType = z.enum(CONTENT_TYPES);
const taxonomyIds = z.array(id).max(100);
export const contentReferenceInputSchema = z.object({ contentType, contentId: id });
export const taxonomyCreateSchema = z.object({ kind: z.enum(["tag", "category"]), name: z.string().trim().min(1).max(120) });
export const taxonomyRenameSchema = z.object({ name: z.string().trim().min(1).max(120) });
export const taxonomyListQuerySchema = z.object({
  includeArchived: z.enum(["true", "false"]).default("false"),
});
export const referenceFiltersSchema = z.object({ contentType: contentType.optional(), contentId: id.optional(), subjectId: id.optional(), taxonomyId: id.optional(), search: z.string().trim().max(120).optional() });
export const referenceTaxonomyPatchSchema = z.object({ taxonomyIds });
export const collectionFiltersSchema = z.object({ state: z.enum(["draft", "published", "archived"]).optional(), scope: z.enum(["faculty", "subject"]).optional(), contentType: contentType.optional(), subjectId: id.optional(), taxonomyId: id.optional(), search: z.string().trim().max(120).optional() });
export const collectionCreateSchema = z.object({ scope: z.enum(["faculty", "subject"]), subjectId: id.nullable(), title: z.string().trim().min(1).max(200), description: z.string().max(2000).nullable(), references: z.array(contentReferenceInputSchema).max(500) });
export const collectionPatchSchema = z.object({ title: z.string().trim().min(1).max(200).optional(), description: z.string().max(2000).nullable().optional() }).refine((value) => value.title !== undefined || value.description !== undefined, { message: "At least one collection field is required" });
export const collectionReferencesSchema = z.object({ references: z.array(contentReferenceInputSchema).max(500) });
export const idParamSchema = z.object({ id });
export const typedReferenceParamSchema = z.object({ contentType, contentId: id });
