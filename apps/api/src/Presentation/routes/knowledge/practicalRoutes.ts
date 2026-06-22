import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { requireFeature } from "../../middleware/planGuard";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseParams, checkUploadSize, checkUploadMime } from "../../middleware/validate";
import type { IPracticalActivityService } from "../../../Domain/services/knowledge/IPracticalActivityService";
import type { ISubmissionGradingService } from "../../../Domain/services/knowledge/ISubmissionGradingService";
import {
  activityIdParamSchema,
  attachmentIdParamSchema,
  createPracticalBodySchema,
  subjectIdParamSchema,
  updatePracticalBodySchema,
} from "../../schemas/knowledge/practicalSchemas";
import { createPracticalSubmissionRouter } from "./practicalSubmissionRoutes";

export function createPracticalRouter(practicalService: IPracticalActivityService, submissionService: ISubmissionGradingService): Hono {
  const r = new Hono();

  r.route("/", createPracticalSubmissionRouter(submissionService));

  // GET /knowledge/practical/subject/:subjectId
  r.get("/subject/:subjectId", authenticate, async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const visibleOnly = c.get("user").role === "student";
    const result = await practicalService.getActivities(subjectId, visibleOnly);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/practical/:activityId
  r.get("/:activityId", authenticate, async (c) => {
    const { activityId } = parseParams(c, activityIdParamSchema);
    const result = await practicalService.getActivity(activityId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // POST /knowledge/practical/subject/:subjectId
  r.post("/subject/:subjectId", authenticate, authorize("assistant"), requireFeature("practical_activities"), async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const body = await parseBody(c, createPracticalBodySchema);

    const result = await practicalService.createActivity(c.get("user").sub, subjectId, {
      ...body,
      visibleFrom:    body.visibleFrom ?? undefined,
      uploadsOpenAt:  body.uploadsOpenAt ?? undefined,
      uploadsCloseAt: body.uploadsCloseAt ?? undefined,
      scoreColumnId:  body.scoreColumnId ?? undefined,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // PATCH /knowledge/practical/:activityId
  r.patch("/:activityId", authenticate, authorize("assistant"), async (c) => {
    const { activityId } = parseParams(c, activityIdParamSchema);
    const body = await parseBody(c, updatePracticalBodySchema);

    const result = await practicalService.updateActivity(c.get("user").sub, activityId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // DELETE /knowledge/practical/:activityId
  r.delete("/:activityId", authenticate, authorize("assistant"), async (c) => {
    const { activityId } = parseParams(c, activityIdParamSchema);

    const result = await practicalService.deleteActivity(c.get("user").sub, activityId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Aktivnost obrisana" });
  });

  // POST /knowledge/practical/:activityId/attachments
  r.post("/:activityId/attachments", authenticate, authorize("assistant"), async (c) => {
    const { activityId } = parseParams(c, activityIdParamSchema);

    let form: FormData;
    try { form = await c.req.formData(); } catch { return sendError(c, structuredError(MessageCode.INVALID_MULTIPART), 400); }

    const fileField = form.get("file");
    if (!fileField || typeof fileField === "string") return sendError(c, structuredError(MessageCode.FILE_FIELD_REQUIRED), 400);

    const file   = fileField as File;
    checkUploadSize(c, file);
    checkUploadMime(file);
    const buffer = Buffer.from(await file.arrayBuffer());

    const result = await practicalService.uploadAttachment(
      c.get("user").sub, activityId, file.name, file.type || "application/octet-stream", buffer,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // DELETE /knowledge/practical/:activityId/attachments/:attachmentId
  r.delete("/:activityId/attachments/:attachmentId", authenticate, authorize("assistant"), async (c) => {
    const { activityId } = parseParams(c, activityIdParamSchema);
    const { attachmentId } = parseParams(c, attachmentIdParamSchema);

    const result = await practicalService.deleteAttachment(c.get("user").sub, activityId, attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Fajl obrisan" });
  });

  // GET /knowledge/practical/attachments/:attachmentId/download
  r.get("/attachments/:attachmentId/download", authenticate, async (c) => {
    const { attachmentId } = parseParams(c, attachmentIdParamSchema);
    const result = await practicalService.getAttachmentDownloadUrl(attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ url: result.value });
  });

  return r;
}
