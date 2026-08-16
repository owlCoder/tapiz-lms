import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { mediaLibraryFileParamSchema, mediaLibrarySubjectParamSchema } from "../../schemas/media/inlineImageSchemas";
import { inlineImageLibrarySchema, mediaLibraryDeleteResultSchema } from "./inlineImageResponses";

/**
 * Internal web-editor contracts. The web SDK has a small handwritten resource for these endpoints;
 * keeping them out of the generated public SDK avoids unrelated OpenAPI-generator churn while the
 * library surface is still editor-specific. They are still mounted through the contract router, so
 * request/response parsing and auth behavior stay contract-first.
 */
const clients = () => [] as const;

export const mediaLibraryListContract = defineContract({
  operationId: "mediaLibraryList",
  tags: ["media-library"],
  method: "get",
  path: "/subjects/:subjectId/images",
  security: { type: "bearer", roles: ["assistant"] },
  // Shared by Docs and Decks, so requiring either feature here would incorrectly block the other.
  // The owning editor page remains feature-gated; this service still enforces subject membership.
  requiredFeatures: [],
  clientTargets: clients(),
  request: { params: mediaLibrarySubjectParamSchema },
  responses: withErrors({
    200: { json: inlineImageLibrarySchema },
  }, [400, 401, 403, 500]),
});

export const mediaLibraryDeleteContract = defineContract({
  operationId: "mediaLibraryDelete",
  tags: ["media-library"],
  method: "delete",
  path: "/subjects/:subjectId/images/:fileId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: clients(),
  request: { params: mediaLibraryFileParamSchema },
  responses: withErrors({
    200: { json: mediaLibraryDeleteResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const mediaLibraryContractManifest = defineContractRouter({
  prefix: "/media-library",
  routes: [mediaLibraryListContract, mediaLibraryDeleteContract],
});
