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

/** Mirrors `Domain/dto/posts/PollOptionDto.ts`. */
export const pollOptionSchema = z.object({
  id: z.number().int(),
  label: z.string(),
  position: z.number().int(),
  voteCount: z.number().int(),
});

/** Mirrors `Domain/dto/posts/PollOptionDto.ts`'s `PollDto`. `myVote` is the requester's own option id, or null if unvoted/not a student. */
export const pollSchema = z.object({
  closesAt: z.string().nullable(),
  options: z.array(pollOptionSchema),
  myVote: z.number().int().nullable(),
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
  pinnedAt: z.string().nullable(),
  poll: pollSchema.nullable(),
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
  pinnedAt: z.string().nullable(),
  poll: pollSchema.nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** `POST /:id/poll/vote` result — returns the fresh poll state (updated counts + own vote). */
export const pollVoteResultSchema = pollSchema;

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
  pinnedAt: z.string().nullable(),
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

// ── Post templates (#82) ─────────────────────────────────────────────────────

/** Mirrors `Domain/models/PostTemplate.ts` (wire shape: `Date` fields serialize to ISO strings). */
export const postTemplateSchema = z.object({
  id: z.number().int(),
  assistant_id: z.number().int(),
  subjectId: z.number().int().nullable(),
  name: z.string(),
  title: z.string(),
  content: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const postTemplateListSchema = z.array(postTemplateSchema);

/** Mirrors `DELETE /posts/templates/:templateId`'s `{ ok: true }` body. */
export const postTemplateDeleteResultSchema = z.object({
  ok: z.literal(true),
});
