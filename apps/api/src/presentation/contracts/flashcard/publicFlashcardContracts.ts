import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { flashcardPublicTokenParamSchema } from "../../schemas/flashcard/flashcardSchemas";
import { publicFlashcardSetSchema } from "./flashcardResponses";

/** Public (unauthenticated) read of a shared flashcard set via opaque token — read-only. */
export const publicFlashcardSetGetContract = defineContract({
  operationId: "publicFlashcardSetGet",
  tags: ["flashcards"],
  method: "get",
  path: "/:token",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: flashcardPublicTokenParamSchema },
  responses: withErrors({
    200: { json: publicFlashcardSetSchema },
  }, [400, 404, 410, 500]),
});

export const publicFlashcardContractManifest = defineContractRouter({
  prefix: "/public/flashcard-sets",
  routes: [publicFlashcardSetGetContract],
});
