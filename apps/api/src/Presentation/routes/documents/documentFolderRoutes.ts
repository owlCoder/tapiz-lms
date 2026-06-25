import { Hono } from "hono";
import type { IDocumentFolderService } from "../../../Domain/services/documents/IDocumentFolderService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  documentFolderCreateContract,
  documentFolderDeleteContract,
  documentFolderMoveContract,
  documentFolderShareContract,
  documentFolderUnshareContract,
  documentFolderUpdateContract,
  documentFoldersContractManifest,
} from "../../contracts/documents/documentFoldersContracts";

export function createDocumentFolderRouter(folderService: IDocumentFolderService): Hono {
  const r = new Hono();

  mountContractRouter(r, documentFoldersContractManifest, {
    documentFolderCreate: async (c, { body }) => {
      const result = await folderService.create(c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentFolderCreateContract, 201, result.value);
    },

    documentFolderUpdate: async (c, { params, body }) => {
      const result = await folderService.update(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentFolderUpdateContract, 200, result.value);
    },

    documentFolderMove: async (c, { params, body }) => {
      const result = await folderService.move(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentFolderMoveContract, 200, result.value);
    },

    documentFolderDelete: async (c, { params }) => {
      const result = await folderService.delete(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentFolderDeleteContract, 200, { ok: true });
    },

    documentFolderShare: async (c, { params, body }) => {
      const result = await folderService.share(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentFolderShareContract, 201, { ok: true });
    },

    documentFolderUnshare: async (c, { params }) => {
      const result = await folderService.unshare(params.id, c.get("user").sub, params.assistantId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, documentFolderUnshareContract, 200, { ok: true });
    },
  });

  return r;
}
