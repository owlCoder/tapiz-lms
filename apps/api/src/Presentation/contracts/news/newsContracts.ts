import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { createNewsSchema, newsIdParamSchema, updateNewsSchema } from "../../schemas/newsSchemas";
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
  responses: {
    200: { json: z.array(newsPostSchema) },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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
  responses: {
    201: { json: newsPostSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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
  responses: {
    200: { json: newsPostSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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
  responses: {
    200: { json: newsDeleteResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const newsContractManifest = defineContractRouter({
  prefix: "/news",
  routes: [listPublicNewsContract, listAllNewsContract, createNewsContract, updateNewsContract, deleteNewsContract],
});
