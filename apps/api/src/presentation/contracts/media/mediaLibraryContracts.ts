import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { mediaLibraryFileParamSchema, mediaLibrarySubjectParamSchema } from "../../schemas/media/inlineImageSchemas";
import { inlineImageLibrarySchema, mediaLibraryDeleteResultSchema } from "./inlineImageResponses";

export const mediaLibraryListContract = defineContract({
  operationId: "mediaLibraryList",
  tags: ["media-library"],
  method: "get",
  path: "/subjects/:subjectId/images",
  security: { type: "bearer", roles: ["assistant"] },
  // Shared by Docs and Decks, so requiring either feature here would incorrectly block the other.
  // The owning editor page remains feature-gated; this service still enforces subject membership.
  requiredFeatures: [],
  clientTargets: ["typescript"],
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
  clientTargets: ["typescript"],
  request: { params: mediaLibraryFileParamSchema },
  responses: withErrors({
    200: { json: mediaLibraryDeleteResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const mediaLibraryContractManifest = defineContractRouter({
  prefix: "/media-library",
  routes: [mediaLibraryListContract, mediaLibraryDeleteContract],
});
