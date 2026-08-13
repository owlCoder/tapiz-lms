import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema, withErrors } from "../envelopes";
import { createNewsSchema, newsIdParamSchema, updateNewsSchema } from "../../schemas/news/newsSchemas";
import { newsDeleteResultSchema, newsPostSchema } from "./newsResponses";

export const listPublicNewsContract = defineContract({
  operationId: "newsListPublic",
  tags: ["news"],
  method: "get",
  path: "/public",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: z.array(newsPostSchema) },
    500: { json: errorEnvelopeSchema },
  },
});

export const listAllNewsContract = defineContract({
  operationId: "newsListAll",
  tags: ["news"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: z.array(newsPostSchema) },
  }, [401, 403, 500]),
});

export const createNewsContract = defineContract({
  operationId: "newsCreate",
  tags: ["news"],
  method: "post",
  path: "/",
  security: { type: "bearer", roles: ["super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createNewsSchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: newsPostSchema },
  }, [400, 401, 403, 500]),
});

export const updateNewsContract = defineContract({
  operationId: "newsUpdate",
  tags: ["news"],
  method: "patch",
  path: "/:id",
  security: { type: "bearer", roles: ["super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: newsIdParamSchema, body: updateNewsSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: newsPostSchema },
  }, [400, 401, 403, 404, 500]),
});

export const deleteNewsContract = defineContract({
  operationId: "newsDelete",
  tags: ["news"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: newsIdParamSchema },
  responses: withErrors({
    200: { json: newsDeleteResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const newsContractManifest = defineContractRouter({
  prefix: "/news",
  routes: [listPublicNewsContract, listAllNewsContract, createNewsContract, updateNewsContract, deleteNewsContract],
});
