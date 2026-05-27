import { Hono } from "hono";
import { authenticate, authorize } from "../middleware/auth";
import { requireFeature } from "../middleware/planGuard";
import { sendError } from "../middleware/errorHandler";
import { parseBody, parseParams } from "../middleware/validate";
import type { IPracticalActivityService } from "../../Domain/services/knowledge/IPracticalActivityService";
import {
  activityIdParamSchema,
  attachmentIdParamSchema,
  createPracticalBodySchema,
  fileIdParamSchema,
  gradeSubmissionBodySchema,
  submissionIdParamSchema,
  subjectIdParamSchema,
  updatePracticalBodySchema,
} from "../schemas/knowledgeSchemas";

export function createPracticalRouter(practicalService: IPracticalActivityService): Hono {
  const r = new Hono();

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
      visibleFrom: body.visibleFrom ?? undefined,
      uploadsOpenAt: body.uploadsOpenAt ?? undefined,
      uploadsCloseAt: body.uploadsCloseAt ?? undefined,
      scoreColumnId: body.scoreColumnId ?? undefined,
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
    try { form = await c.req.formData(); } catch { return sendError(c, "Neispravan multipart/form-data zahtev", 400); }

    const fileField = form.get("file");
    if (!fileField || typeof fileField === "string") return sendError(c, "Polje 'file' je obavezno", 400);

    const file   = fileField as File;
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

  // GET /knowledge/practical/:activityId/submissions
  r.get("/:activityId/submissions", authenticate, authorize("assistant"), async (c) => {
    const { activityId } = parseParams(c, activityIdParamSchema);
    const result = await practicalService.getAllSubmissions(c.get("user").sub, activityId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/practical/:activityId/my-submission
  r.get("/:activityId/my-submission", authenticate, authorize("student"), async (c) => {
    const { activityId } = parseParams(c, activityIdParamSchema);
    const result = await practicalService.getMySubmission(activityId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value ?? null);
  });

  // POST /knowledge/practical/:activityId/submit
  r.post("/:activityId/submit", authenticate, authorize("student"), async (c) => {
    const { activityId } = parseParams(c, activityIdParamSchema);

    let form: FormData;
    try { form = await c.req.formData(); } catch { return sendError(c, "Neispravan multipart/form-data zahtev", 400); }

    const fileField = form.get("file");
    if (!fileField || typeof fileField === "string") return sendError(c, "Polje 'file' je obavezno", 400);

    const file   = fileField as File;
    const buffer = Buffer.from(await file.arrayBuffer());

    const result = await practicalService.uploadSubmissionFile(
      c.get("user").sub, activityId, file.name, file.type || "application/octet-stream", buffer,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // DELETE /knowledge/practical/:activityId/submit/:fileId
  r.delete("/:activityId/submit/:fileId", authenticate, authorize("student"), async (c) => {
    const { activityId } = parseParams(c, activityIdParamSchema);
    const { fileId } = parseParams(c, fileIdParamSchema);

    const result = await practicalService.deleteSubmissionFile(c.get("user").sub, activityId, fileId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Fajl obrisan" });
  });

  // GET /knowledge/practical/submission-files/:fileId/download
  r.get("/submission-files/:fileId/download", authenticate, async (c) => {
    const { fileId } = parseParams(c, fileIdParamSchema);
    const user = c.get("user");
    const result = await practicalService.getSubmissionFileDownloadUrl(fileId, user.sub, user.role as "student" | "assistant");
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ url: result.value });
  });

  // PATCH /knowledge/practical/submissions/:submissionId/grade
  r.patch("/submissions/:submissionId/grade", authenticate, authorize("assistant"), async (c) => {
    const { submissionId } = parseParams(c, submissionIdParamSchema);
    const body = await parseBody(c, gradeSubmissionBodySchema);

    const result = await practicalService.gradeSubmission(c.get("user").sub, submissionId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Ocena sačuvana" });
  });

  return r;
}
