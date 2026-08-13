import { Hono } from "hono";
import type { IFlashcardService } from "../../../Domain/services/flashcard/IFlashcardService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  flashcardContractManifest,
  flashcardCreateContract,
  flashcardDeleteContract,
  flashcardListContract,
  flashcardSetCreateContract,
  flashcardSetDeleteContract,
  flashcardSetListContract,
  flashcardSetUpdateContract,
  flashcardShareLinkCreateContract,
  flashcardShareLinkGetContract,
  flashcardShareLinkRevokeContract,
  flashcardUpdateContract,
} from "../../contracts/flashcard/flashcardContracts";

export function createFlashcardRouter(flashcardService: IFlashcardService): Hono {
  const r = new Hono();

  mountContractRouter(r, flashcardContractManifest, {
    flashcardSetList: async (c) => {
      const result = await flashcardService.listMySets(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, flashcardSetListContract, 200, result.value);
    },

    flashcardSetCreate: async (c, { body }) => {
      const result = await flashcardService.createSet(c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, flashcardSetCreateContract, 201, result.value);
    },

    flashcardSetUpdate: async (c, { params, body }) => {
      const result = await flashcardService.updateSet(c.get("user").sub, params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, flashcardSetUpdateContract, 200, result.value);
    },

    flashcardSetDelete: async (c, { params }) => {
      const result = await flashcardService.deleteSet(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, flashcardSetDeleteContract, 200, { ok: true });
    },

    flashcardList: async (c, { params }) => {
      const result = await flashcardService.listCards(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, flashcardListContract, 200, result.value);
    },

    flashcardCreate: async (c, { params, body }) => {
      const result = await flashcardService.addCard(c.get("user").sub, params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, flashcardCreateContract, 201, result.value);
    },

    flashcardUpdate: async (c, { params, body }) => {
      const result = await flashcardService.updateCard(c.get("user").sub, params.id, params.cardId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, flashcardUpdateContract, 200, result.value);
    },

    flashcardDelete: async (c, { params }) => {
      const result = await flashcardService.deleteCard(c.get("user").sub, params.id, params.cardId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, flashcardDeleteContract, 200, { ok: true });
    },

    flashcardShareLinkGet: async (c, { params }) => {
      const result = await flashcardService.getShareLink(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, flashcardShareLinkGetContract, 200, result.value);
    },

    flashcardShareLinkCreate: async (c, { params, body }) => {
      const result = await flashcardService.createShareLink(
        c.get("user").sub,
        params.id,
        body.expiresAt != null ? new Date(body.expiresAt) : null,
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, flashcardShareLinkCreateContract, 201, result.value);
    },

    flashcardShareLinkRevoke: async (c, { params }) => {
      const result = await flashcardService.revokeShareLink(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, flashcardShareLinkRevokeContract, 200, { ok: true });
    },
  });

  return r;
}
