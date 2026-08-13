import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  createFolderSchema,
  folderIdParamSchema,
  folderShareParamSchema,
  moveFolderSchema,
  shareFolderSchema,
  updateFolderSchema,
} from "../../schemas/documents/documentSchemas";
import { documentFolderSchema, okResultSchema } from "./documentsResponses";

export const documentFolderCreateContract = defineContract({
  operationId: "documentFolderCreate",
  tags: ["documents"],
  method: "post",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { body: createFolderSchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: documentFolderSchema },
  }, [400, 401, 403, 500]),
});

export const documentFolderUpdateContract = defineContract({
  operationId: "documentFolderUpdate",
  tags: ["documents"],
  method: "patch",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript", "android"],
  request: { params: folderIdParamSchema, body: updateFolderSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: documentFolderSchema },
  }, [400, 401, 403, 404, 500]),
});

export const documentFolderMoveContract = defineContract({
  operationId: "documentFolderMove",
  tags: ["documents"],
  method: "post",
  path: "/:id/move",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: folderIdParamSchema, body: moveFolderSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: documentFolderSchema },
  }, [400, 401, 403, 404, 500]),
});

export const documentFolderDeleteContract = defineContract({
  operationId: "documentFolderDelete",
  tags: ["documents"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript", "android"],
  request: { params: folderIdParamSchema },
  responses: withErrors({
    200: { json: okResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const documentFolderShareContract = defineContract({
  operationId: "documentFolderShare",
  tags: ["documents"],
  method: "post",
  path: "/:id/shares",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: folderIdParamSchema, body: shareFolderSchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: okResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const documentFolderUnshareContract = defineContract({
  operationId: "documentFolderUnshare",
  tags: ["documents"],
  method: "delete",
  path: "/:id/shares/:assistantId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: folderShareParamSchema },
  responses: withErrors({
    200: { json: okResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const documentFoldersContractManifest = defineContractRouter({
  prefix: "/document-folders",
  routes: [
    documentFolderCreateContract,
    documentFolderUpdateContract,
    documentFolderMoveContract,
    documentFolderDeleteContract,
    documentFolderShareContract,
    documentFolderUnshareContract,
  ],
});
