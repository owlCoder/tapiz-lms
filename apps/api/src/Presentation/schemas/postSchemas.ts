import { z } from "zod";

const id = z.coerce.number().int().positive();
const nonEmptyString = z.string().trim().min(1);

export const subjectIdParamSchema = z.object({ subjectId: id });
export const postIdParamSchema = z.object({ id: id });
export const attachmentIdParamSchema = z.object({ attachmentId: id });
export const postAttachmentParamsSchema = z.object({ id: id, attachmentId: id });

export const postListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const createPostBodySchema = z.object({
  title: nonEmptyString.max(300),
  content: nonEmptyString,
  isPublished: z.boolean().optional(),
  publishAt: z.string().datetime().optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable(),
  lockAfter: z.string().datetime().optional().nullable(),
  notifyOnPublish: z.boolean().optional(),
  publishToAllGroups: z.boolean().optional(),
});

export const updatePostBodySchema = z.object({
  title: nonEmptyString.max(300).optional(),
  content: nonEmptyString.optional(),
  isPublished: z.boolean().optional(),
  publishAt: z.string().datetime().optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable(),
  lockAfter: z.string().datetime().optional().nullable(),
  notifyOnPublish: z.boolean().optional(),
  publishToAllGroups: z.boolean().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const schedulePostBodySchema = z.object({
  publishAt: z.string().datetime().nullable(),
  notifyOnPublish: z.boolean().optional(),
  publishToAllGroups: z.boolean().optional(),
});
