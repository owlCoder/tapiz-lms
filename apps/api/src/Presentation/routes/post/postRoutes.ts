import { Hono } from "hono";
import type { IPostService } from "../../../Domain/services/post/IPostService";
import { authenticate, authorize } from "../../middleware/auth";
import { requireFeature } from "../../middleware/planGuard";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseParams, parseQuery, checkUploadSize, checkUploadMime } from "../../middleware/validate";
import {
  attachmentIdParamSchema,
  createPostBodySchema,
  postAttachmentParamsSchema,
  postIdParamSchema,
  postListQuerySchema,
  schedulePostBodySchema,
  subjectIdParamSchema,
  updatePostBodySchema,
} from "../../schemas/postSchemas";

function isStudentVisibleContent(isPublished: boolean, publishAt: Date | null, expiresAt: Date | null): boolean {
  const now = new Date();
  return isPublished && (!publishAt || publishAt <= now) && (!expiresAt || expiresAt > now);
}

export function createPostRouter(postService: IPostService): Hono {
  const r = new Hono();

  r.get("/subject/:subjectId", authenticate, async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const user          = c.get("user");
    const publishedOnly = user.role === "student";
    const { page, limit } = parseQuery(c, postListQuerySchema);
    const result = await postService.getBySubject(subjectId, publishedOnly, page, limit);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/attachments/:attachmentId/download", authenticate, async (c) => {
    const { attachmentId } = parseParams(c, attachmentIdParamSchema);
    const result = await postService.getAttachmentDownloadUrl(attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ url: result.value });
  });

  r.get("/:id", authenticate, async (c) => {
    const { id } = parseParams(c, postIdParamSchema);
    const result = await postService.getById(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (
      c.get("user").role === "student" &&
      !isStudentVisibleContent(result.value.isPublished, result.value.publishAt, result.value.expiresAt)
    ) {
      return sendError(c, structuredError(MessageCode.POST_NOT_FOUND), 404);
    }
    return c.json(result.value);
  });

  r.post("/subject/:subjectId", authenticate, authorize("assistant"), requireFeature("posts"), async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const body = await parseBody(c, createPostBodySchema);
    const result = await postService.create(c.get("user").sub, subjectId, {
      title:              body.title,
      content:            body.content,
      isPublished:        body.isPublished ?? false,
      publishAt:          body.publishAt  != null ? new Date(body.publishAt)  : null,
      expiresAt:          body.expiresAt  != null ? new Date(body.expiresAt)  : null,
      notifyOnPublish:    body.notifyOnPublish    ?? false,
      publishToAllGroups: body.publishToAllGroups ?? false,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/:id", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, postIdParamSchema);
    const body = await parseBody(c, updatePostBodySchema);
    const result = await postService.update(c.get("user").sub, id, {
      ...body,
      publishAt:  body.publishAt  != null ? new Date(body.publishAt)  : (body.publishAt === null ? null : undefined),
      expiresAt:  body.expiresAt  != null ? new Date(body.expiresAt)  : (body.expiresAt  === null ? null : undefined),
      lockAfter:  body.lockAfter  != null ? new Date(body.lockAfter)  : (body.lockAfter  === null ? null : undefined),
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/:id/schedule", authenticate, authorize("assistant"), requireFeature("posts"), async (c) => {
    const { id } = parseParams(c, postIdParamSchema);
    const body = await parseBody(c, schedulePostBodySchema);
    const result = await postService.schedule(
      c.get("user").sub, id,
      body.publishAt ? new Date(body.publishAt) : null,
      body.notifyOnPublish ?? false,
      body.publishToAllGroups ?? false,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, postIdParamSchema);
    const result = await postService.delete(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Objava obrisana" });
  });

  r.post("/:id/attachments", authenticate, authorize("assistant"), async (c) => {
    const { id: postId } = parseParams(c, postIdParamSchema);
    let form: FormData;
    try { form = await c.req.formData(); } catch { return sendError(c, structuredError(MessageCode.INVALID_MULTIPART), 400); }
    const fileField = form.get("file");
    if (!fileField || typeof fileField === "string") return sendError(c, structuredError(MessageCode.FILE_FIELD_REQUIRED), 400);
    const file     = fileField as File;
    checkUploadSize(c, file);
    checkUploadMime(file);
    const mimeType = file.type || "application/octet-stream";
    const buffer   = Buffer.from(await file.arrayBuffer());
    const result = await postService.uploadAttachment(c.get("user").sub, postId, file.name, mimeType, buffer);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.delete("/:id/attachments/:attachmentId", authenticate, authorize("assistant"), async (c) => {
    const { id: postId, attachmentId } = parseParams(c, postAttachmentParamsSchema);
    const result = await postService.deleteAttachment(c.get("user").sub, postId, attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Fajl obrisan" });
  });

  return r;
}
