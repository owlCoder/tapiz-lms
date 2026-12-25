import { z } from "zod";

/** Mirrors `Domain/dto/materials/MaterialAttachmentDto.ts`. */
export const materialAttachmentSchema = z.object({
  id: z.int(),
  material_id: z.int(),
  fileId: z.string(),
  fileName: z.string(),
  mimeType: z.string(),
  size: z.int(),
  uploadedAt: z.string(),
});

/** Mirrors `Domain/models/Material.ts`'s `Material` (the `create`/`update`/`schedule`/`delete` write-path return shape). */
export const materialSchema = z.object({
  id: z.int(),
  title: z.string(),
  description: z.string(),
  folder: z.string(),
  sortOrder: z.int(),
  subject_id: z.int(),
  assistant_id: z.int(),
  isPublished: z.boolean(),
  isLocked: z.boolean(),
  publishAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  lockAfter: z.string().nullable(),
  notifyOnPublish: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Mirrors `Domain/dto/materials/MaterialSummaryDto.ts` (the grouped/list read shape). */
export const materialSummarySchema = z.object({
  id: z.int(),
  title: z.string(),
  description: z.string(),
  folder: z.string(),
  sortOrder: z.int(),
  subject_id: z.int(),
  assistant_id: z.int(),
  isPublished: z.boolean(),
  isLocked: z.boolean(),
  publishAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  lockAfter: z.string().nullable(),
  notifyOnPublish: z.boolean(),
  attachmentCount: z.int(),
  attachments: z.array(materialAttachmentSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Mirrors `Domain/dto/materials/MaterialDetailDto.ts` (the single-material read shape). */
export const materialDetailSchema = z.object({
  id: z.int(),
  title: z.string(),
  description: z.string(),
  folder: z.string(),
  sortOrder: z.int(),
  subject_id: z.int(),
  assistant_id: z.int(),
  isPublished: z.boolean(),
  isLocked: z.boolean(),
  attachments: z.array(materialAttachmentSchema),
  publishAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  lockAfter: z.string().nullable(),
  notifyOnPublish: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Mirrors `Domain/repositories/material/IMaterialRepository.ts`'s `MaterialPage`. */
export const materialPageSchema = z.object({
  data: z.array(materialSummarySchema),
  total: z.int(),
  totalPages: z.int(),
  page: z.int(),
});

/** Mirrors `Domain/dto/materials/MaterialSummaryDto.ts[]` (the grouped-by-folder read shape). */
export const materialSummaryListSchema = z.array(materialSummarySchema);

/** Mirrors `IMaterialPublicTokenService`'s `PublicTokenDto`. */
export const materialPublicTokenSchema = z.object({
  token: z.string(),
  expiresAt: z.string().nullable(),
});

/** Mirrors `IMaterialPublicTokenService`'s `PublicTokenDto | null` (`getToken` may return no active token). */
export const materialPublicTokenOrNullSchema = materialPublicTokenSchema.nullable();

/** Mirrors `getAttachmentDownloadUrl`'s `{ url: string }` response (signed-URL redirect, not a binary stream). */
export const materialDownloadUrlSchema = z.object({ url: z.string() });

/** Mirrors `materialPublicRoutes.ts`'s `getPublicMaterial` response: `PublicMaterialDto` with each attachment annotated with a resolved `downloadUrl` (set by the service, not the DTO type itself — see `IMaterialPublicTokenService.getPublicMaterial`). */
export const publicMaterialSchema = z.object({
  id: z.int(),
  title: z.string(),
  description: z.string(),
  folder: z.string(),
  attachments: z.array(materialAttachmentSchema.extend({ downloadUrl: z.string().nullable() })),
});

export const materialMessageSchema = z.object({ message: z.string() });
