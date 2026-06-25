import { Hono } from "hono";
import type { IDocumentService } from "../../../Domain/services/documents/IDocumentService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  documentAcquireLeaseContract,
  documentCreateContract,
  documentDeleteContract,
  documentDuplicateContract,
  documentGetByIdContract,
  documentGetSharesContract,
  documentMarkSharesSeenContract,
  documentMoveContract,
  documentRefreshLeaseContract,
  documentReleaseLeaseContract,
  documentShareContract,
  documentTreeContract,
  documentUnseenCountContract,
  documentUnshareContract,
  documentUpdateContract,
  documentsContractManifest,
} from "../../contracts/documents/documentsContracts";

export function createDocumentRouter(documentService: IDocumentService): Hono {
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

  return r;
}
