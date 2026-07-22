import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { flashcardPublicTokenParamSchema } from "../../schemas/flashcardSchemas";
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
  responses: {
    200: { json: publicFlashcardSetSchema },
    400: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    410: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const publicFlashcardContractManifest = defineContractRouter({
  prefix: "/public/flashcard-sets",
  routes: [publicFlashcardSetGetContract],
});
