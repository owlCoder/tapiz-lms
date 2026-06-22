import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseParams, checkUploadSize, checkUploadMime } from "../../middleware/validate";
import type { ISubmissionGradingService } from "../../../Domain/services/knowledge/ISubmissionGradingService";
import {
  activityIdParamSchema,
  fileIdParamSchema,
  gradeSubmissionBodySchema,
  submissionIdParamSchema,
} from "../../schemas/knowledge/practicalSchemas";

export function createPracticalSubmissionRouter(submissionService: ISubmissionGradingService): Hono {
  const r = new Hono();

  // GET /knowledge/practical/:activityId/submissions
  r.get("/:activityId/submissions", authenticate, authorize("assistant"), async (c) => {
    const { activityId } = parseParams(c, activityIdParamSchema);
    const result = await submissionService.getAllSubmissions(c.get("user").sub, activityId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/practical/:activityId/my-submission
  r.get("/:activityId/my-submission", authenticate, authorize("student"), async (c) => {
    const { activityId } = parseParams(c, activityIdParamSchema);
    const result = await submissionService.getMySubmission(activityId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value ?? null);
  });

  // POST /knowledge/practical/:activityId/submit
  r.post("/:activityId/submit", authenticate, authorize("student"), async (c) => {
    const { activityId } = parseParams(c, activityIdParamSchema);

    let form: FormData;
    try { form = await c.req.formData(); } catch { return sendError(c, structuredError(MessageCode.INVALID_MULTIPART), 400); }

    const fileField = form.get("file");
    if (!fileField || typeof fileField === "string") return sendError(c, structuredError(MessageCode.FILE_FIELD_REQUIRED), 400);

    const file   = fileField as File;
    checkUploadSize(c, file);
    checkUploadMime(file);
    const buffer = Buffer.from(await file.arrayBuffer());

    const result = await submissionService.uploadSubmissionFile(
      c.get("user").sub, activityId, file.name, file.type || "application/octet-stream", buffer,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // DELETE /knowledge/practical/:activityId/submit/:fileId
  r.delete("/:activityId/submit/:fileId", authenticate, authorize("student"), async (c) => {
    const { activityId } = parseParams(c, activityIdParamSchema);
    const { fileId } = parseParams(c, fileIdParamSchema);

    const result = await submissionService.deleteSubmissionFile(c.get("user").sub, activityId, fileId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Fajl obrisan" });
  });

  // GET /knowledge/practical/submission-files/:fileId/download
  r.get("/submission-files/:fileId/download", authenticate, async (c) => {
    const { fileId } = parseParams(c, fileIdParamSchema);
    const user = c.get("user");
    const result = await submissionService.getSubmissionFileDownloadUrl(fileId, user.sub, user.role as "student" | "assistant");
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ url: result.value });
  });

  // PATCH /knowledge/practical/submissions/:submissionId/grade
  r.patch("/submissions/:submissionId/grade", authenticate, authorize("assistant"), async (c) => {
    const { submissionId } = parseParams(c, submissionIdParamSchema);
    const body = await parseBody(c, gradeSubmissionBodySchema);

    const result = await submissionService.gradeSubmission(c.get("user").sub, submissionId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Ocena sačuvana" });
  });

  return r;
}
