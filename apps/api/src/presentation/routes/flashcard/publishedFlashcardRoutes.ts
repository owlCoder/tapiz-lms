import { Hono } from "hono";
import type { IPublishedFlashcardService } from "../../../Domain/services/flashcard/IPublishedFlashcardService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  publishedFlashcardContractManifest,
  publishedFlashcardSetCardsContract,
  publishedFlashcardSetCreateContract,
  publishedFlashcardSetDeleteContract,
  publishedFlashcardSetListContract,
  publishedFlashcardSetPublishContract,
  studentPublishedFlashcardCardsContract,
  studentPublishedFlashcardSetListContract,
} from "../../contracts/flashcard/publishedFlashcardContracts";

/*
 * Every handler below passes `c.get("user").sub` as the caller id and never reads an owner id
 * out of the body. `publishFromBankBodySchema` has no owner field at all, so there is nothing
 * to forge; authorization itself lives entirely in `PublishedFlashcardService`.
 */
export function createPublishedFlashcardRouter(service: IPublishedFlashcardService): Hono {
  const r = new Hono();

  mountContractRouter(r, publishedFlashcardContractManifest, {
    publishedFlashcardSetList: async (c) => {
      const result = await service.listMySets(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, publishedFlashcardSetListContract, 200, result.value);
    },

    publishedFlashcardSetCreate: async (c, { params, body }) => {
      const result = await service.publishFromBank(c.get("user").sub, params.bankId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, publishedFlashcardSetCreateContract, 201, result.value);
    },

    publishedFlashcardSetCards: async (c, { params }) => {
      const result = await service.listCardsAsAssistant(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, publishedFlashcardSetCardsContract, 200, result.value);
    },

    publishedFlashcardSetPublish: async (c, { params, body }) => {
      const result = await service.setPublished(c.get("user").sub, params.id, body.published);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, publishedFlashcardSetPublishContract, 200, result.value);
    },

    publishedFlashcardSetDelete: async (c, { params }) => {
      const result = await service.deleteSet(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, publishedFlashcardSetDeleteContract, 200, { ok: true });
    },

    studentPublishedFlashcardSetList: async (c, { params }) => {
      const result = await service.listForSubject(c.get("user").sub, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, studentPublishedFlashcardSetListContract, 200, result.value);
    },

    studentPublishedFlashcardCards: async (c, { params }) => {
      const result = await service.listCardsAsStudent(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, studentPublishedFlashcardCardsContract, 200, result.value);
    },
  });

  return r;
}
