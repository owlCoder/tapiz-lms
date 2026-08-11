import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { coursePreviewResultSchema, coursePreviewTargetTypeSchema, coursePreviewViewerOptionsSchema } from "./coursePreviewResponses";

const subjectParamsSchema = z.object({ subjectId: z.coerce.number().int().positive() });
const previewQuerySchema = z.object({
  asOf: z.string().datetime({ offset: true }),
  target: coursePreviewTargetTypeSchema,
  studentId: z.coerce.number().int().positive().optional(),
  group: z.coerce.number().int().min(1).max(100).optional(),
  direction: z.string().trim().min(1).max(10).optional(),
});

export const coursePreviewViewersContract = defineContract({
  operationId: "coursePreviewViewers",
  tags: ["course-preview"],
  method: "get",
  path: "/subjects/:subjectId/viewers",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: subjectParamsSchema },
  responses: withErrors({ 200: { json: coursePreviewViewerOptionsSchema } }, [400, 401, 403, 500]),
});

export const coursePreviewRunContract = defineContract({
  operationId: "coursePreviewRun",
  tags: ["course-preview"],
  method: "get",
  path: "/subjects/:subjectId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: subjectParamsSchema, query: previewQuerySchema },
  responses: withErrors({ 200: { json: coursePreviewResultSchema } }, [400, 401, 403, 404, 500]),
});

export const coursePreviewContractManifest = defineContractRouter({
  prefix: "/course-preview",
  routes: [coursePreviewViewersContract, coursePreviewRunContract],
});
