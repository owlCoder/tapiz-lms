import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { bulkGradeCommitSchema } from "../../schemas/scoresheet/scoreSheetSchemas";
import { bulkGradeCommitResultSchema, bulkGradePreviewResultSchema } from "./scoreSheetResponses";

/**
 * Multipart file upload (`FormData` with a `file` field plus `sheetId`/`columnId` context
 * fields). `request.body` is intentionally omitted — the legacy handler does manual
 * `c.req.formData()` parsing with file-specific checks (`checkUploadSize` BEFORE buffering via
 * `arrayBuffer()`, `checkUploadMime`, `MessageCode.INVALID_MULTIPART`/`FILE_FIELD_REQUIRED`
 * structured errors, and a separate `bulkGradeImportContextSchema.safeParse` for the non-file
 * fields with a plain-string 400 message) that don't map onto `parseFormBody`'s generic
 * Zod-over-`c.req.parseBody()` validation. Kept as manual parsing inside the handler per the
 * established convention (see `contracts/post/postContracts.ts`'s `postUploadAttachmentContract`)
 * for requests `ContractRequest`/`parseFormBody` can't faithfully express; `contentType` is still
 * declared for documentation/OpenAPI purposes.
 */
export const bulkGradeImportPreviewContract = defineContract({
  operationId: "bulkGradeImportPreview",
  tags: ["scoresheet"],
  method: "post",
  path: "/bulk-grade-import/preview",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { contentType: "multipart/form-data" },
  responses: {
    200: { json: bulkGradePreviewResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    413: { json: errorEnvelopeSchema },
    415: { json: errorEnvelopeSchema },
    423: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const bulkGradeImportCommitContract = defineContract({
  operationId: "bulkGradeImportCommit",
  tags: ["scoresheet"],
  method: "post",
  path: "/bulk-grade-import/commit",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: bulkGradeCommitSchema, contentType: "application/json" },
  responses: {
    200: { json: bulkGradeCommitResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    423: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const bulkGradeImportContractManifest = defineContractRouter({
  prefix: "/score-sheets",
  routes: [
    bulkGradeImportPreviewContract,
    bulkGradeImportCommitContract,
  ],
});
