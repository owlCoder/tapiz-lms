import { Hono } from "hono";
import type { IPostService } from "../../../Domain/services/post/IPostService";
import type { IPostTemplateService } from "../../../Domain/services/post/IPostTemplateService";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { checkUploadSize, checkUploadMime } from "../../middleware/validate";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  postAttachmentDownloadContract,
  postContractManifest,
  postCreateContract,
  postDeleteAttachmentContract,
  postDeleteContract,
  postGetByIdContract,
  postListBySubjectContract,
  postScheduleContract,
  postTemplateCreateContract,
  postTemplateDeleteContract,
  postTemplateListContract,
  postTemplateUpdateContract,
  postUpdateContract,
  postUploadAttachmentContract,
  postVotePollContract,
} from "../../contracts/post/postContracts";

function isStudentVisibleContent(isPublished: boolean, publishAt: Date | null, expiresAt: Date | null): boolean {
  const now = new Date();
  return isPublished && (!publishAt || publishAt <= now) && (!expiresAt || expiresAt > now);
}

export function createPostRouter(postService: IPostService, postTemplateService: IPostTemplateService): Hono {
  const r = new Hono();

  mountContractRouter(r, postContractManifest, {
    postListBySubject: async (c, { params, query }) => {
      const user          = c.get("user");
      const publishedOnly = user.role === "student";
      const requesterStudentId = user.role === "student" ? user.sub : null;
      const result = await postService.getBySubject(params.subjectId, publishedOnly, query.page, query.limit, requesterStudentId, { id: user.sub, role: user.role });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, postListBySubjectContract, 200, result.value);
    },

    postAttachmentDownload: async (c, { params }) => {
      const result = await postService.getAttachmentDownloadUrl(params.attachmentId, { id: c.get("user").sub, role: c.get("user").role });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, postAttachmentDownloadContract, 200, { url: result.value });
    },

    postTemplateList: async (c) => {
      const result = await postTemplateService.list(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, postTemplateListContract, 200, result.value);
    },

    postTemplateCreate: async (c, { body }) => {
      const result = await postTemplateService.create(c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, postTemplateCreateContract, 201, result.value);
    },

    postTemplateUpdate: async (c, { body, params }) => {
      const result = await postTemplateService.update(params.templateId, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, postTemplateUpdateContract, 200, result.value);
    },

    postTemplateDelete: async (c, { params }) => {
      const result = await postTemplateService.delete(params.templateId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, postTemplateDeleteContract, 200, { ok: true });
    },

    postGetById: async (c, { params }) => {
      const user = c.get("user");
      const requesterStudentId = user.role === "student" ? user.sub : null;
      const result = await postService.getById(params.id, requesterStudentId, { id: user.sub, role: user.role });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (
        c.get("user").role === "student" &&
        !isStudentVisibleContent(result.value.isPublished, result.value.publishAt, result.value.expiresAt)
      ) {
        return sendError(c, structuredError(MessageCode.POST_NOT_FOUND), 404);
      }
      return respond(c, postGetByIdContract, 200, result.value);
    },

    postCreate: async (c, { params, body }) => {
      const result = await postService.create(c.get("user").sub, params.subjectId, {
        title:              body.title,
        content:            body.content,
        isPublished:        body.isPublished ?? false,
        publishAt:          body.publishAt  != null ? new Date(body.publishAt)  : null,
        expiresAt:          body.expiresAt  != null ? new Date(body.expiresAt)  : null,
        notifyOnPublish:    body.notifyOnPublish    ?? false,
        publishToAllGroups: body.publishToAllGroups ?? false,
        pollOptions:        body.pollOptions,
        pollClosesAt:       body.pollClosesAt != null ? new Date(body.pollClosesAt) : null,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, postCreateContract, 201, result.value);
    },

    postUpdate: async (c, { params, body }) => {
      const result = await postService.update(c.get("user").sub, params.id, {
        ...body,
        publishAt:  body.publishAt  != null ? new Date(body.publishAt)  : (body.publishAt === null ? null : undefined),
        expiresAt:  body.expiresAt  != null ? new Date(body.expiresAt)  : (body.expiresAt  === null ? null : undefined),
        lockAfter:  body.lockAfter  != null ? new Date(body.lockAfter)  : (body.lockAfter  === null ? null : undefined),
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, postUpdateContract, 200, result.value);
    },

    postSchedule: async (c, { params, body }) => {
      const result = await postService.schedule(
        c.get("user").sub, params.id,
        body.publishAt ? new Date(body.publishAt) : null,
        body.notifyOnPublish ?? false,
        body.publishToAllGroups ?? false,
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, postScheduleContract, 200, result.value);
    },

    postDelete: async (c, { params }) => {
      const result = await postService.delete(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, postDeleteContract, 200, { message: "Objava obrisana" });
    },

    // Manual multipart parsing (not `parseFormBody`): needs the raw `File` for
    // `checkUploadSize` BEFORE buffering via `arrayBuffer()`, plus `checkUploadMime` and
    // structured `INVALID_MULTIPART`/`FILE_FIELD_REQUIRED` errors — see contract comment.
    postUploadAttachment: async (c, { params }) => {
      let form: FormData;
      try { form = await c.req.formData(); } catch { return sendError(c, structuredError(MessageCode.INVALID_MULTIPART), 400); }
      const fileField = form.get("file");
      if (!fileField || typeof fileField === "string") return sendError(c, structuredError(MessageCode.FILE_FIELD_REQUIRED), 400);
      const file     = fileField as File;
      checkUploadSize(c, file);
      checkUploadMime(file);
      const mimeType = file.type || "application/octet-stream";
      const buffer   = Buffer.from(await file.arrayBuffer());
      const result = await postService.uploadAttachment(c.get("user").sub, params.id, file.name, mimeType, buffer);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, postUploadAttachmentContract, 201, result.value);
    },

    postDeleteAttachment: async (c, { params }) => {
      const result = await postService.deleteAttachment(c.get("user").sub, params.id, params.attachmentId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, postDeleteAttachmentContract, 200, { message: "Fajl obrisan" });
    },

    postVotePoll: async (c, { params, body }) => {
      const studentId = c.get("user").sub;
      const voteResult = await postService.votePoll(studentId, params.id, body.optionId);
      if (!voteResult.ok) return sendError(c, voteResult.error, voteResult.statusCode);
      const freshResult = await postService.getById(params.id, studentId, { id: studentId, role: "student" });
      if (!freshResult.ok) return sendError(c, freshResult.error, freshResult.statusCode);
      return respond(c, postVotePollContract, 200, freshResult.value.poll ?? { closesAt: null, options: [], myVote: null });
    },
  });

  return r;
}
