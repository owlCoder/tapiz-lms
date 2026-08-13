import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseParams, checkUploadSize, checkUploadMime } from "../../middleware/validate";
import type { ISubmissionGradingService } from "../../../Domain/services/knowledge/ISubmissionGradingService";
import { activityIdParamSchema } from "../../schemas/knowledge/practicalSchemas";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  duplicateGroupsContract,
  gradingQueueContract,
  mySubmissionContract,
  submissionContractManifest,
  submissionFileDeleteContract,
  submissionFileDownloadContract,
  submissionGradeContract,
  submissionsListContract,
} from "../../contracts/knowledge/submissionContracts";

export function createPracticalSubmissionRouter(submissionService: ISubmissionGradingService): Hono {
  const r = new Hono();

  mountContractRouter(r, submissionContractManifest, {
    knowledgeSubmissionsList: async (c, { params }) => {
      const result = await submissionService.getAllSubmissions(c.get("user").sub, params.activityId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, submissionsListContract, 200, result.value);
    },

    knowledgeGradingQueue: async (c) => {
      const result = await submissionService.getGradingQueue(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, gradingQueueContract, 200, result.value);
    },

    knowledgeMySubmission: async (c, { params }) => {
      const result = await submissionService.getMySubmission(params.activityId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, mySubmissionContract, 200, result.value ?? null);
    },

    knowledgeSubmissionFileDelete: async (c, { params }) => {
      const result = await submissionService.deleteSubmissionFile(c.get("user").sub, params.activityId, params.fileId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, submissionFileDeleteContract, 200, { message: "Fajl obrisan" });
    },

    knowledgeSubmissionFileDownload: async (c, { params }) => {
      const user = c.get("user");
      const result = await submissionService.getSubmissionFileDownloadUrl(params.fileId, user.sub, user.role as "student" | "assistant");
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, submissionFileDownloadContract, 200, { url: result.value });
    },

    knowledgeSubmissionGrade: async (c, { params, body }) => {
      const result = await submissionService.gradeSubmission(c.get("user").sub, params.submissionId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, submissionGradeContract, 200, { message: "Ocena sačuvana" });
    },

    knowledgeDuplicateGroups: async (c, { params }) => {
      const result = await submissionService.getDuplicateGroups(c.get("user").sub, params.activityId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, duplicateGroupsContract, 200, result.value);
    },
  });

  // POST /knowledge/practical/:activityId/submit — NOT migrated: multipart file upload
  // (`formData()` + MIME/size checks), same reasoning as the practical attachment upload route.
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

  return r;
}
