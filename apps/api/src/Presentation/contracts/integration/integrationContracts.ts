import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { integrationGradesQuerySchema, integrationStudentsQuerySchema } from "../../schemas/integration/integrationSchemas";
import { integrationGradeListSchema, integrationStudentListSchema } from "./integrationResponses";

// Public machine-to-machine read API (external systems, e.g. a university's student-records
// office). API-key-auth, not JWT — never exposed to the SDK/UI (`clientTargets: []`).

export const integrationGradesContract = defineContract({
  operationId: "integrationGrades",
  tags: ["integration"],
  method: "get",
  path: "/grades",
  security: { type: "apiKey", scope: "grades:read" },
  requiredFeatures: [],
  clientTargets: [],
  request: { query: integrationGradesQuerySchema },
  responses: {
    200: { json: integrationGradeListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const integrationStudentsContract = defineContract({
  operationId: "integrationStudents",
  tags: ["integration"],
  method: "get",
  path: "/students",
  security: { type: "apiKey", scope: "students:read" },
  requiredFeatures: [],
  clientTargets: [],
  request: { query: integrationStudentsQuerySchema },
  responses: {
    200: { json: integrationStudentListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const integrationContractManifest = defineContractRouter({
  prefix: "/integrations/v1",
  routes: [integrationGradesContract, integrationStudentsContract],
});
