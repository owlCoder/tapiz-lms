import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseParams, checkUploadSize, checkUploadMime } from "../../middleware/validate";
import type { IPracticalActivityService } from "../../../Domain/services/knowledge/IPracticalActivityService";
import type { ISubmissionGradingService } from "../../../Domain/services/knowledge/ISubmissionGradingService";
import { activityIdParamSchema } from "../../schemas/knowledge/practicalSchemas";
import { createPracticalSubmissionRouter } from "./practicalSubmissionRoutes";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  practicalAttachmentDeleteContract,
  practicalAttachmentDownloadContract,
  practicalContractManifest,
  practicalCreateContract,
  practicalDeleteContract,
  practicalDetailContract,
  practicalBySubjectContract,
  practicalUpdateContract,
} from "../../contracts/knowledge/practicalContracts";

export function createPracticalRouter(practicalService: IPracticalActivityService, submissionService: ISubmissionGradingService): Hono {
  const r = new Hono();

  r.route("/", createPracticalSubmissionRouter(submissionService));

  mountContractRouter(r, practicalContractManifest, {
    knowledgePracticalBySubject: async (c, { params }) => {
      const visibleOnly = c.get("user").role === "student";
      const result = await practicalService.getActivities(params.subjectId, visibleOnly, { id: c.get("user").sub, role: c.get("user").role });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, practicalBySubjectContract, 200, result.value);
    },

    knowledgePracticalDetail: async (c, { params }) => {
      const result = await practicalService.getActivity(params.activityId, { id: c.get("user").sub, role: c.get("user").role });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, practicalDetailContract, 200, result.value);
    },

    knowledgePracticalCreate: async (c, { params, body }) => {
      const result = await practicalService.createActivity(c.get("user").sub, params.subjectId, {
        ...body,
        visibleFrom:    body.visibleFrom ?? undefined,
        uploadsOpenAt:  body.uploadsOpenAt ?? undefined,
        uploadsCloseAt: body.uploadsCloseAt ?? undefined,
        scoreColumnId:  body.scoreColumnId ?? undefined,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, practicalCreateContract, 201, result.value);
    },

    knowledgePracticalUpdate: async (c, { params, body }) => {
      const result = await practicalService.updateActivity(c.get("user").sub, params.activityId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, practicalUpdateContract, 200, result.value);
    },

    knowledgePracticalDelete: async (c, { params }) => {
      const result = await practicalService.deleteActivity(c.get("user").sub, params.activityId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, practicalDeleteContract, 200, { message: "Aktivnost obrisana" });
    },

    knowledgePracticalAttachmentDelete: async (c, { params }) => {
      const result = await practicalService.deleteAttachment(c.get("user").sub, params.activityId, params.attachmentId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, practicalAttachmentDeleteContract, 200, { message: "Fajl obrisan" });
    },

    knowledgePracticalAttachmentDownload: async (c, { params }) => {
      const result = await practicalService.getAttachmentDownloadUrl(params.attachmentId, { id: c.get("user").sub, role: c.get("user").role });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, practicalAttachmentDownloadContract, 200, { url: result.value });
    },
  });

  // POST /knowledge/practical/:activityId/attachments — NOT migrated: multipart file upload
  // (`formData()` + MIME/size checks), no `respond()` request descriptor models raw `File` bodies.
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

  return r;
}
