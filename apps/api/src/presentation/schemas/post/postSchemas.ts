import { z } from "zod";

const id = z.coerce.number().int().positive();
const nonEmptyString = z.string().trim().min(1);
const isoDateTime = z.string().datetime({ offset: true });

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
  publishAt: isoDateTime.optional().nullable(),
  expiresAt: isoDateTime.optional().nullable(),
  lockAfter: isoDateTime.optional().nullable(),
  notifyOnPublish: z.boolean().optional(),
  publishToAllGroups: z.boolean().optional(),
  pollOptions: z.array(z.object({ label: nonEmptyString.max(200) })).min(2).max(10).optional(),
  pollClosesAt: isoDateTime.optional().nullable(),
});

export const votePollBodySchema = z.object({
  optionId: id,
});

export const updatePostBodySchema = z.object({
  title: nonEmptyString.max(300).optional(),
  content: nonEmptyString.optional(),
  isPublished: z.boolean().optional(),
  publishAt: isoDateTime.optional().nullable(),
  expiresAt: isoDateTime.optional().nullable(),
  lockAfter: isoDateTime.optional().nullable(),
  notifyOnPublish: z.boolean().optional(),
  publishToAllGroups: z.boolean().optional(),
  // true pins (stamped server-side, so a client can't forge the pin order), false unpins.
  pinned: z.boolean().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const schedulePostBodySchema = z.object({
  publishAt: isoDateTime.nullable(),
  notifyOnPublish: z.boolean().optional(),
  publishToAllGroups: z.boolean().optional(),
});

// ── Post templates (#82) ─────────────────────────────────────────────────────

export const postTemplateIdParamSchema = z.object({ templateId: id });

export const createPostTemplateBodySchema = z.object({
  name: nonEmptyString.max(200),
  title: z.string().trim().max(300).optional(),
  content: nonEmptyString,
  subjectId: id.nullable().optional(),
});

export const updatePostTemplateBodySchema = z.object({
  name: nonEmptyString.max(200).optional(),
  title: z.string().trim().max(300).optional(),
  content: nonEmptyString.optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });
