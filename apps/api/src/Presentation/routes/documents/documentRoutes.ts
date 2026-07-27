import { Hono } from "hono";
import type { IDocumentService } from "../../../Domain/services/documents/IDocumentService";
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
import { documentIdParamSchema } from "../../schemas/documentSchemas";
import {
  documentAcquireLeaseContract,
  documentCreateContract,
  documentDeleteContract,
  documentDuplicateContract,
  documentGetByIdContract,
  documentGetSharesContract,
  documentMarkSharesSeenContract,
  documentMoveContract,
  documentRealtimeTokenContract,
  documentRefreshLeaseContract,
  documentReleaseLeaseContract,
  documentShareContract,
  documentTreeContract,
  documentUnseenCountContract,
  documentUnshareContract,
  documentUpdateContract,
  documentsContractManifest,
} from "../../contracts/documents/documentsContracts";

export function createDocumentRouter(
  documentService: IDocumentService,
  imageService: InlineImageService,
  realtimeTokenService: RealtimeTokenService,
): Hono {
  const r = new Hono();

  mountContractRouter(r, documentsContractManifest, {
    // --- shared badge (static paths before :id) ---
    documentUnseenCount: async (c) => {
      const result = await documentService.countUnseenShares(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentUnseenCountContract, 200, result.value);
    },

    documentMarkSharesSeen: async (c) => {
      const result = await documentService.markSharesSeen(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentMarkSharesSeenContract, 200, { ok: true });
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
