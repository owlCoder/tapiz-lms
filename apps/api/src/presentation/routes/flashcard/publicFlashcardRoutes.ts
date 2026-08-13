import { Hono } from "hono";
import type { IFlashcardService } from "../../../Domain/services/flashcard/IFlashcardService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  publicFlashcardContractManifest,
  publicFlashcardSetGetContract,
} from "../../contracts/flashcard/publicFlashcardContracts";

export function createPublicFlashcardRouter(flashcardService: IFlashcardService): Hono {
  const r = new Hono();

  mountContractRouter(r, publicFlashcardContractManifest, {
    publicFlashcardSetGet: async (c, { params }) => {
      const result = await flashcardService.getPublicSet(params.token);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, publicFlashcardSetGetContract, 200, result.value);
    },
  });

  return r;
}
