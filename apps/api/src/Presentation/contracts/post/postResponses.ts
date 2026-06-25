import { z } from "zod";

/** Mirrors `Domain/dto/posts/PostAttachmentDto.ts` (wire shape: `Date` fields serialize to ISO strings). */
export const postAttachmentSchema = z.object({
  id: z.number().int(),
  post_id: z.number().int(),
  fileId: z.string(),
  fileName: z.string(),
  mimeType: z.string(),
  size: z.number().int(),
  uploadedAt: z.string(),
});

/** Mirrors `Domain/dto/posts/PostSummaryDto.ts`, as returned by `getBySubject` (list). */
export const postSummarySchema = z.object({
  id: z.number().int(),
  title: z.string(),
  contentPreview: z.string(),
  isPublished: z.boolean(),
  subject_id: z.number().int(),
  assistant_id: z.number().int(),
  attachmentCount: z.number().int(),
  attachments: z.array(postAttachmentSchema),
  publishAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  lockAfter: z.string().nullable(),
  notifyOnPublish: z.boolean(),
  publishToAllGroups: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Mirrors the `PostPage` shape returned by `IPostService.getBySubject`. */
export const postPageSchema = z.object({
  data: z.array(postSummarySchema),
  total: z.number().int(),
  totalPages: z.number().int(),
  page: z.number().int(),
});

/** Mirrors `Domain/dto/posts/PostDetailDto.ts`, as returned by `getById`/`create`/`update`/`schedule`. */
export const postDetailSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  content: z.string(),
  isPublished: z.boolean(),
  subject_id: z.number().int(),
  assistant_id: z.number().int(),
  attachments: z.array(postAttachmentSchema),
  publishAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  lockAfter: z.string().nullable(),
  notifyOnPublish: z.boolean(),
  publishToAllGroups: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/**
 * `create`/`update`/`schedule` resolve to `Domain/models/Post.ts` (the bare model, no
 * `attachments` field) per `IPostService`, NOT `PostDetailDto` — preserved exactly as the
 * legacy handlers returned `result.value` straight from the service.
 */
export const postModelSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  content: z.string(),
  isPublished: z.boolean(),
  subject_id: z.number().int(),
  assistant_id: z.number().int(),
  publishAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  lockAfter: z.string().nullable(),
  notifyOnPublish: z.boolean(),
  publishToAllGroups: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Mirrors the current `r.get("/attachments/:attachmentId/download", ...)` handler's `{ url }` body. */
export const postAttachmentDownloadUrlSchema = z.object({
  url: z.string(),
});

/** Mirrors the current `r.delete("/:id", ...)` handler's `{ message }` body. */
export const postDeleteResultSchema = z.object({
  message: z.string(),
});

/** Mirrors the current `r.delete("/:id/attachments/:attachmentId", ...)` handler's `{ message }` body. */
export const postAttachmentDeleteResultSchema = z.object({
  message: z.string(),
});
