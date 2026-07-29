import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { studentImportSchema } from "../../schemas/admin/studentImportSchemas";
import { studentImportCommitSchema, studentImportPreviewSchema } from "./studentImportResponses";

/**
 * Faculty manager only. Not offered to assistants: creating accounts in bulk is an administrative
 * act over the whole faculty roster, unlike the single-student create an assistant may do for their
 * own group. super_admin is excluded because the target faculty is read from the JWT claim.
 */
const studentImportSecurity = { type: "bearer" as const, roles: ["faculty_manager" as const] };

export const studentImportPreviewContract = defineContract({
  operationId: "studentImportPreview",
  tags: ["admin", "students"],
  method: "post",
  path: "/students/import/preview",
  security: studentImportSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: studentImportSchema, contentType: "application/json" },
  responses: {
    200: { json: studentImportPreviewSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const studentImportCommitContract = defineContract({
  operationId: "studentImportCommit",
  tags: ["admin", "students"],
  method: "post",
  path: "/students/import/commit",
  security: studentImportSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: studentImportSchema, contentType: "application/json" },
  responses: {
    200: { json: studentImportCommitSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const studentImportContractManifest = defineContractRouter({
  prefix: "/admin",
  routes: [studentImportPreviewContract, studentImportCommitContract],
});
