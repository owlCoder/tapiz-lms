import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { courseDesignPlanSchema, courseDesignWorkspaceSchema } from "./courseDesignResponses";

const params = z.object({ subjectId: z.coerce.number().int().positive() });

export const courseDesignGetContract = defineContract({
  operationId: "courseDesignGet", tags: ["course-design"], method: "get", path: "/subjects/:subjectId",
  security: { type: "bearer", roles: ["assistant"] }, requiredFeatures: [], clientTargets: ["typescript"], request: { params },
  responses: withErrors({ 200: { json: courseDesignWorkspaceSchema } }, [400, 401, 403, 404, 500]),
});
export const courseDesignSaveDraftContract = defineContract({
  operationId: "courseDesignSaveDraft", tags: ["course-design"], method: "put", path: "/subjects/:subjectId/draft",
  security: { type: "bearer", roles: ["assistant"] }, requiredFeatures: [], clientTargets: ["typescript"],
  request: { params, body: z.object({ baseVersion: z.int().positive(), plan: courseDesignPlanSchema }), contentType: "application/json" },
  responses: withErrors({ 200: { json: courseDesignWorkspaceSchema } }, [400, 401, 403, 404, 409, 500]),
});
export const courseDesignDiscardDraftContract = defineContract({
  operationId: "courseDesignDiscardDraft", tags: ["course-design"], method: "delete", path: "/subjects/:subjectId/draft",
  security: { type: "bearer", roles: ["assistant"] }, requiredFeatures: [], clientTargets: ["typescript"], request: { params },
  responses: withErrors({ 200: { json: courseDesignWorkspaceSchema } }, [400, 401, 403, 404, 500]),
});
export const courseDesignPublishContract = defineContract({
  operationId: "courseDesignPublish", tags: ["course-design"], method: "post", path: "/subjects/:subjectId/publish",
  security: { type: "bearer", roles: ["assistant"] }, requiredFeatures: [], clientTargets: ["typescript"], request: { params },
  responses: withErrors({ 200: { json: courseDesignWorkspaceSchema } }, [400, 401, 403, 404, 409, 500]),
});

export const courseDesignContractManifest = defineContractRouter({
  prefix: "/course-design",
  routes: [courseDesignGetContract, courseDesignSaveDraftContract, courseDesignDiscardDraftContract, courseDesignPublishContract],
});
