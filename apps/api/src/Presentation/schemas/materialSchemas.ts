import { z } from "zod";

const id = z.coerce.number().int().positive();
const nonEmptyString = z.string().trim().min(1);

export const subjectIdParamSchema = z.object({ subjectId: id });
export const materialIdParamSchema = z.object({ id: id });
export const attachmentIdParamSchema = z.object({ attachmentId: id });
export const materialAttachmentParamsSchema = z.object({ id: id, attachmentId: id });
export const materialPublicTokenParamSchema = z.object({ token: z.string().trim().min(1) });

export const materialListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const createMaterialBodySchema = z.object({
  title: nonEmptyString.max(300),
  description: z.string().optional(),
  folder: z.string().optional(),
  publishAt: z.string().datetime().optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable(),
  lockAfter: z.string().datetime().optional().nullable(),
  notifyOnPublish: z.boolean().optional(),
});

export const updateMaterialBodySchema = z.object({
  title: nonEmptyString.max(300).optional(),
  description: z.string().optional(),
  folder: z.string().optional(),
  isLocked: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  publishAt: z.string().datetime().optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable(),
  lockAfter: z.string().datetime().optional().nullable(),
  notifyOnPublish: z.boolean().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const scheduleMaterialBodySchema = z.object({
  publishAt: z.string().datetime().nullable(),
  notifyOnPublish: z.boolean().optional(),
});

export const reorderMaterialsBodySchema = z.object({
  orderedIds: z.array(id).min(1),
});

export const createMaterialPublicTokenBodySchema = z.object({
  expiresAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: "expiresAt mora biti validan datum" }).nullable().optional(),
});
