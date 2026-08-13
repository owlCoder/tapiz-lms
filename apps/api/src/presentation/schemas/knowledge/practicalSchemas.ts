import { z } from "zod";

const id = z.coerce.number().int().positive();
const nonEmptyString = z.string().trim().min(1);

export const activityIdParamSchema  = z.object({ activityId: id });
export const attachmentIdParamSchema = z.object({ attachmentId: id });
export const fileIdParamSchema      = z.object({ fileId: id });
export const submissionIdParamSchema = z.object({ submissionId: id });
/** Combined params for `/:activityId/attachments/:attachmentId` routes (contract `request.params` must validate both segments at once). */
export const activityAttachmentIdParamSchema = z.object({ activityId: id, attachmentId: id });
/** Combined params for `/:activityId/submit/:fileId` routes. */
export const activityFileIdParamSchema = z.object({ activityId: id, fileId: id });

export const createPracticalBodySchema = z.object({
  title:            nonEmptyString.max(300),
  activityType:     z.string().max(100).optional(),
  description:      z.string().optional(),
  visibleFrom:      z.string().nullable().optional(),
  uploadsOpenAt:    z.string().nullable().optional(),
  uploadsCloseAt:   z.string().nullable().optional(),
  allowedMimeTypes: z.array(z.string()).optional(),
  maxFileSizeMb:    z.number().int().positive().optional(),
  scoreColumnId:    z.number().int().positive().nullable().optional(),
});

export const updatePracticalBodySchema = z.object({
  title:            nonEmptyString.max(300).optional(),
  activityType:     z.string().max(100).optional(),
  description:      z.string().optional(),
  visibleFrom:      z.string().nullable().optional(),
  uploadsOpenAt:    z.string().nullable().optional(),
  uploadsCloseAt:   z.string().nullable().optional(),
  allowedMimeTypes: z.array(z.string()).optional(),
  maxFileSizeMb:    z.number().int().positive().optional(),
  scoreColumnId:    z.number().int().positive().nullable().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const gradeSubmissionBodySchema = z.object({
  score:   z.number().min(0).optional(),
  comment: z.string().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const subjectIdParamSchema = z.object({ subjectId: id });
