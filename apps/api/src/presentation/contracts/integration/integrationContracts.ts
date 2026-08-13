import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  integrationGradesExportQuerySchema, integrationGradesQuerySchema, integrationStudentsQuerySchema,
} from "../../schemas/integration/integrationSchemas";
import { integrationGradeListSchema, integrationStudentListSchema } from "./integrationResponses";
import { apiContractChangelogSchema } from "../apiContract/apiContractResponses";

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
  responses: withErrors({
    200: { json: integrationGradeListSchema },
  }, [400, 401, 403, 500]),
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
  responses: withErrors({
    200: { binary: true, contentType: "text/csv; charset=utf-8" },
  }, [400, 401, 403, 500]),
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
  responses: withErrors({
    200: { json: integrationStudentListSchema },
  }, [400, 401, 403, 500]),
});

export const integrationChangelogContract = defineContract({
  operationId: "integrationChangelog",
  tags: ["integration"],
  method: "get",
  path: "/meta/changelog",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: withErrors({ 200: { json: apiContractChangelogSchema } }, [500]),
});

export const integrationContractManifest = defineContractRouter({
  prefix: "/integrations/v1",
  routes: [integrationGradesContract, integrationGradesExportContract, integrationStudentsContract, integrationChangelogContract],
});
