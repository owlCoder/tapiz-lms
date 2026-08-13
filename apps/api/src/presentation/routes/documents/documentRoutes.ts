import { Hono } from "hono";
import type { IDocumentService } from "../../../Domain/services/documents/IDocumentService";
import type { IDocumentTemplateService } from "../../../Domain/services/documents/IDocumentTemplateService";
import type { InlineImageService } from "../../../Application/services/media/InlineImageService";
import type { RealtimeTokenService } from "../../../Application/services/realtime/RealtimeTokenService";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { authenticate, authorize } from "../../middleware/auth";
import { requireFeature } from "../../middleware/planGuard";
import { parseParams, checkInlineImageSize, isUuid } from "../../middleware/validate";
import { documentIdParamSchema } from "../../schemas/documents/documentSchemas";
import { TapizTransferService, collectFileIds } from "../../../Application/services/transfer/TapizTransferService";
import { archiveFileName } from "../../../Application/services/transfer/tapizArchive";
import {
  documentAcquireLeaseContract,
  documentCreateContract,
  documentExportArchiveContract,
  documentExportArchiveBulkContract,
  documentDeleteContract,
  documentDuplicateContract,
  documentGetByIdContract,
  documentGetSharesContract,
  documentMoveContract,
  documentRealtimeTokenContract,
  documentRefreshLeaseContract,
  documentReleaseLeaseContract,
  documentShareContract,
  documentTreeContract,
  documentTemplateCreateContract,
  documentTemplateDeleteContract,
  documentTemplateGetContract,
  documentTemplateListContract,
  documentTemplateUpdateContract,
  documentUnshareContract,
  documentUpdateContract,
  documentsContractManifest,
} from "../../contracts/documents/documentsContracts";

export function createDocumentRouter(
  documentService: IDocumentService,
  imageService: InlineImageService,
  realtimeTokenService: RealtimeTokenService,
  transferService: TapizTransferService,
  templateService: IDocumentTemplateService,
): Hono {
  const r = new Hono();

  mountContractRouter(r, documentsContractManifest, {
    /*
     * `.tapizdoc` download. Like the deck PDF route, the filename stays id-based: document titles
     * are free text (usually Cyrillic here) and `Content-Disposition` cannot carry that reliably,
     * so the client renames the download using the title it already holds.
     */
    documentExportArchive: async (c, { params }) => {
      const loaded = await documentService.loadForExport(params.id, c.get("user").sub);
      if (!loaded.ok) return sendError(c, loaded.error, loaded.statusCode);

      try {
        const archive = await transferService.export({
          kind: "document",
          subjectId: loaded.value.subjectId,
          payload: {
            title: loaded.value.title,
            content: loaded.value.content,
            headerConfig: loaded.value.headerConfig,
            footerConfig: loaded.value.footerConfig,
            pageConfig: loaded.value.pageConfig,
          },
          imageFileIds: collectFileIds(loaded.value.content),
        });
        c.header("Content-Disposition", `attachment; filename="dokument-${params.id}.tapizdoc"`);
        c.header("Cache-Control", "private, no-store");
        return respond(c, documentExportArchiveContract, 200, archive as unknown as BodyInit);
      } catch {
        return sendError(c, structuredError(MessageCode.ARCHIVE_FAILED), 500);
      }
    },

    documentExportArchiveBulk: async (c, { body }) => {
      const assistantId = c.get("user").sub;
      const entries: { fileName: string; archive: Buffer }[] = [];

      /*
       * Sequential, not `Promise.all`: each item fetches its own images, and fanning out N of those
       * at once is exactly the unbounded per-item parallelism the serverless connection budget
       * cannot absorb (see apps/api/CLAUDE.md). The list is capped at 50, so the wall-clock cost of
       * doing this in order stays acceptable.
       */
      for (const id of body.ids) {
        const loaded = await documentService.loadForExport(id, assistantId);
        // One inaccessible id fails the whole export rather than silently returning fewer files
        // than were asked for: a short ZIP looks like success and hides the missing document.
        if (!loaded.ok) return sendError(c, loaded.error, loaded.statusCode);

        try {
          const archive = await transferService.export({
            kind: "document",
            subjectId: loaded.value.subjectId,
            payload: {
              title: loaded.value.title,
              content: loaded.value.content,
              headerConfig: loaded.value.headerConfig,
              footerConfig: loaded.value.footerConfig,
              pageConfig: loaded.value.pageConfig,
            },
            imageFileIds: collectFileIds(loaded.value.content),
          });
          entries.push({ fileName: archiveFileName(loaded.value.title, "document"), archive });
        } catch {
          return sendError(c, structuredError(MessageCode.ARCHIVE_FAILED), 500);
        }
      }

      try {
        const bundle = transferService.bundle(entries);
        c.header("Content-Disposition", `attachment; filename="dokumenti-${entries.length}.zip"`);
        c.header("Cache-Control", "private, no-store");
        return respond(c, documentExportArchiveBulkContract, 200, bundle as unknown as BodyInit);
      } catch {
        return sendError(c, structuredError(MessageCode.ARCHIVE_FAILED), 500);
      }
    },

    documentTree: async (c, { params }) => {
      const result = await documentService.getTree(params.subjectId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentTreeContract, 200, result.value);
    },

    documentCreate: async (c, { body }) => {
      const result = await documentService.create(c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentCreateContract, 201, result.value);
    },

    documentGetById: async (c, { params }) => {
      const result = await documentService.getById(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentGetByIdContract, 200, result.value);
    },

    documentUpdate: async (c, { params, body }) => {
      const result = await documentService.update(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentUpdateContract, 200, result.value);
    },

    /*
     * Faculty templates. Scope comes from the token's `facultyId`, never the request, so the
     * caller can only ever touch their own faculty's library. An assistant with no faculty gets a
     * 400 rather than an empty list, matching `activityLogFaculty`'s handling.
     */
    documentTemplateList: async (c) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await templateService.list(facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentTemplateListContract, 200, result.value);
    },

    documentTemplateGet: async (c, { params }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await templateService.getById(params.id, facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentTemplateGetContract, 200, result.value);
    },

    documentTemplateCreate: async (c, { body }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await templateService.createFromDocument(body, user.sub, user.facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentTemplateCreateContract, 201, result.value);
    },

    documentTemplateUpdate: async (c, { params, body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await templateService.update(params.id, body, facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentTemplateUpdateContract, 200, result.value);
    },

    documentTemplateDelete: async (c, { params }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await templateService.remove(params.id, facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentTemplateDeleteContract, 200, { ok: true });
    },

    documentDelete: async (c, { params }) => {
      const result = await documentService.delete(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentDeleteContract, 200, { ok: true });
    },

    documentDuplicate: async (c, { params, body }) => {
      const result = await documentService.duplicate(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentDuplicateContract, 201, result.value);
    },

    documentMove: async (c, { params, body }) => {
      const result = await documentService.move(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentMoveContract, 200, result.value);
    },

    // --- lease ---
    documentAcquireLease: async (c, { params, body }) => {
      const result = await documentService.acquireLease(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentAcquireLeaseContract, 200, result.value);
    },

    documentRefreshLease: async (c, { params, body }) => {
      const result = await documentService.refreshLease(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentRefreshLeaseContract, 200, result.value);
    },

    documentReleaseLease: async (c, { params, body }) => {
      const result = await documentService.releaseLease(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentReleaseLeaseContract, 200, { ok: true });
    },

    /*
     * Presence token. The document is loaded first so the token is only ever issued for a document
     * the caller may actually open - the Ably capability is scoped to that one channel, so this
     * check is what keeps an assistant out of other documents' presence.
     */
    documentRealtimeToken: async (c, { params }) => {
      const found = await documentService.getById(params.id, c.get("user").sub);
      if (!found.ok) return sendError(c, found.error, found.statusCode);

      const token = await realtimeTokenService.issueToken(
        `doc:${params.id}`,
        c.get("user").sub,
      );
      if (!token.ok) return sendError(c, token.error, token.statusCode);
      return respond(c, documentRealtimeTokenContract, 200, token.value);
    },

    // --- shares ---
    documentGetShares: async (c, { params }) => {
      const result = await documentService.getShares(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentGetSharesContract, 200, result.value);
    },

    documentShare: async (c, { params, body }) => {
      const result = await documentService.share(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentShareContract, 201, { ok: true });
    },

    documentUnshare: async (c, { params }) => {
      const result = await documentService.unshare(params.id, c.get("user").sub, params.assistantId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentUnshareContract, 200, { ok: true });
    },
  });

  /*
   * `.tapizdoc` import. Off-contract for the same reason as the image upload below: real multipart,
   * which a contract's Zod `body` cannot express.
   *
   * Always creates a NEW document rather than overwriting one, so an accidental import can never
   * destroy existing work; the destination subject comes from the request, not from the archive,
   * because a file from another installation names subjects this instance knows nothing about.
   */
  r.post(
    "/import",
    authenticate,
    authorize("assistant"),
    requireFeature("documents"),
    async (c) => {
      const assistantId = c.get("user").sub;

      let form: FormData;
      try { form = await c.req.formData(); } catch { return sendError(c, structuredError(MessageCode.INVALID_MULTIPART), 400); }

      const fileField = form.get("file");
      if (!fileField || typeof fileField === "string") {
        return sendError(c, structuredError(MessageCode.FILE_FIELD_REQUIRED), 400);
      }
      const subjectId = Number(form.get("subjectId"));
      if (!Number.isInteger(subjectId) || subjectId <= 0) {
        return sendError(c, structuredError(MessageCode.VALIDATION_ERROR), 400);
      }
      const folderIdRaw = form.get("folderId");
      const folderId = folderIdRaw && typeof folderIdRaw === "string" && folderIdRaw !== ""
        ? Number(folderIdRaw)
        : null;

      /*
       * Authorize the destination BEFORE unzipping: parsing an archive re-uploads its images into
       * that subject's storage scope, so doing it for a subject the user cannot write to would let
       * anyone push files anywhere. `authorizeImport` runs the same subject/folder access checks as
       * a create, without writing a row.
       */
      const access = await documentService.authorizeImport(assistantId, subjectId, folderId);
      if (!access.ok) return sendError(c, access.error, access.statusCode);

      const parsed = await transferService.import({
        archive: Buffer.from(await (fileField as File).arrayBuffer()),
        expectedKind: "document",
        subjectId,
        actorId: assistantId,
        folderPath: "documents/imported",
      });
      if (!parsed.ok) return sendError(c, parsed.error, parsed.statusCode);

      const created = await documentService.createFromImport(assistantId, {
        title: parsed.value.payload.title,
        subjectId,
        folderId,
        content: parsed.value.payload.content,
        headerConfig: parsed.value.payload.headerConfig,
        footerConfig: parsed.value.payload.footerConfig,
        pageConfig: parsed.value.payload.pageConfig,
      });
      if (!created.ok) return sendError(c, created.error, created.statusCode);
      return c.json(created.value, 201);
    },
  );

  /*
   * Inline images. Off-contract for the same reason as the deck and material upload routes: real
   * multipart, where the size gate must precede `arrayBuffer()` and the MIME sniff needs the raw
   * `File`. Middleware mirrors what `mountContractRouter` applies to this manifest.
   */
  r.post(
    "/:id/images",
    authenticate,
    authorize("assistant"),
    requireFeature("documents"),
    async (c) => {
      const { id: documentId } = parseParams(c, documentIdParamSchema);
      const assistantId = c.get("user").sub;

      const auth = await documentService.authorizeImageUpload(documentId, assistantId);
      if (!auth.ok) return sendError(c, auth.error, auth.statusCode);

      let form: FormData;
      try { form = await c.req.formData(); } catch { return sendError(c, structuredError(MessageCode.INVALID_MULTIPART), 400); }
      const fileField = form.get("file");
      if (!fileField || typeof fileField === "string") {
        return sendError(c, structuredError(MessageCode.FILE_FIELD_REQUIRED), 400);
      }
      const file = fileField as File;
      checkInlineImageSize(c, file);

      const result = await imageService.upload({
        subjectId: auth.value.subjectId,
        actorId: assistantId,
        folderPath: `documents/${documentId}`,
        fileName: file.name || "slika",
        mimeType: file.type || "application/octet-stream",
        buffer: Buffer.from(await file.arrayBuffer()),
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value, 201);
    },
  );

  /** Re-resolves an expiring signed URL for an embedded image. */
  r.get(
    "/:id/images/:fileId",
    authenticate,
    authorize("assistant"),
    requireFeature("documents"),
    async (c) => {
      const { id: documentId } = parseParams(c, documentIdParamSchema);
      const fileId = c.req.param("fileId");
      if (!isUuid(fileId)) return sendError(c, structuredError(MessageCode.INVALID_FILE_TYPE), 400);

      const auth = await documentService.authorizeImageRead(documentId, c.get("user").sub);
      if (!auth.ok) return sendError(c, auth.error, auth.statusCode);

      const result = await imageService.resolveUrl(auth.value.subjectId, fileId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value, 200);
    },
  );

  return r;
}
