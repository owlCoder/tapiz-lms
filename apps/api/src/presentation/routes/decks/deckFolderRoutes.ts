import { Hono } from "hono";
import type { IDeckFolderService } from "../../../Domain/services/decks/IDeckFolderService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  deckFolderCreateContract,
  deckFolderDeleteContract,
  deckFolderMoveContract,
  deckFolderShareContract,
  deckFolderUnshareContract,
  deckFolderUpdateContract,
  deckFoldersContractManifest,
} from "../../contracts/decks/deckFoldersContracts";

export function createDeckFolderRouter(folderService: IDeckFolderService): Hono {
  const r = new Hono();

  mountContractRouter(r, deckFoldersContractManifest, {
    deckFolderCreate: async (c, { body }) => {
      const result = await folderService.create(c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckFolderCreateContract, 201, result.value);
    },

    deckFolderUpdate: async (c, { params, body }) => {
      const result = await folderService.update(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckFolderUpdateContract, 200, result.value);
    },

    deckFolderMove: async (c, { params, body }) => {
      const result = await folderService.move(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckFolderMoveContract, 200, result.value);
    },

    deckFolderDelete: async (c, { params }) => {
      const result = await folderService.delete(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckFolderDeleteContract, 200, { ok: true });
    },

    deckFolderShare: async (c, { params, body }) => {
      const result = await folderService.share(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckFolderShareContract, 201, { ok: true });
    },

    deckFolderUnshare: async (c, { params }) => {
      const result = await folderService.unshare(params.id, c.get("user").sub, params.assistantId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deckFolderUnshareContract, 200, { ok: true });
    },
  });

  return r;
}
