import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  integrationGradesExportQuerySchema, integrationGradesQuerySchema, integrationStudentsQuerySchema,
} from "../../schemas/integration/integrationSchemas";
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

/**
 * Bulk CSV export of grades for a subject (all enrolled students, or one when `studentId` is
 * given) — same auth/scope as `integrationGradesContract`, kept as a separate contract because
 * a `respond()` response descriptor is one fixed shape (json OR binary) per status, not a
 * runtime choice; a university's SIS integration hits this for a spreadsheet-ready download
 * instead of parsing the JSON list itself.
 */
export const integrationGradesExportContract = defineContract({
  operationId: "integrationGradesExport",
  tags: ["integration"],
  method: "get",
  path: "/grades/export",
  security: { type: "apiKey", scope: "grades:read" },
  requiredFeatures: [],
  clientTargets: [],
  request: { query: integrationGradesExportQuerySchema },
  responses: {
    200: { binary: true, contentType: "text/csv; charset=utf-8" },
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
  routes: [integrationGradesContract, integrationGradesExportContract, integrationStudentsContract],
});
