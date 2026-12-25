import { z } from "zod";
import { errorEnvelopeSchema, withErrors } from "../envelopes";

const date = z.string();
const contentType = z.enum(["document", "deck", "form", "material", "quiz", "practical_activity"]);
export const taxonomySchema = z.object({ id: z.int(), facultyId: z.int(), kind: z.enum(["tag", "category"]), name: z.string(), archivedAt: date.nullable(), createdBy: z.int(), updatedBy: z.int(), createdAt: date, updatedAt: date });
export const referenceSchema = z.object({ id: z.int(), facultyId: z.int(), contentType, contentId: z.int(), subjectId: z.int().nullable(), title: z.string(), taxonomyIds: z.array(z.int()) });
export const collectionSchema = z.object({ id: z.int(), facultyId: z.int(), ownerId: z.int(), ownerRole: z.enum(["assistant", "faculty_manager"]), scope: z.enum(["faculty", "subject"]), subjectId: z.int().nullable(), title: z.string(), description: z.string().nullable(), state: z.enum(["draft", "published", "archived"]), references: z.array(referenceSchema), createdAt: date, updatedAt: date, publishedAt: date.nullable(), archivedAt: date.nullable() });
export const taxonomyListResponseSchema = z.array(taxonomySchema);
export const referenceListResponseSchema = z.array(referenceSchema);
export const collectionListResponseSchema = z.array(collectionSchema);
export const errorResponse = { 400: { json: errorEnvelopeSchema }, 401: { json: errorEnvelopeSchema }, 403: { json: errorEnvelopeSchema }, 404: { json: errorEnvelopeSchema }, 409: { json: errorEnvelopeSchema }, 500: { json: errorEnvelopeSchema } } as const;
export const taxonomyResponses = withErrors({ 200: { json: taxonomySchema } }, [400, 401, 403, 404, 409, 500]);
export const referenceResponses = withErrors({ 200: { json: referenceSchema } }, [400, 401, 403, 404, 409, 500]);
export const collectionResponses = withErrors({ 200: { json: collectionSchema } }, [400, 401, 403, 404, 409, 500]);
