import { defineContract, defineContractRouter } from "../defineContract";
export { scoreSheetDistributionContract } from "./scoresheetDistributionContract";
import { scoreSheetDistributionContract } from "./scoresheetDistributionContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  addColumnSchema, addRowSchema, columnIdParamSchema, copyColumnsSchema, reorderColumnsSchema,
  renameSheetSchema, rowIdParamSchema, scoreSheetListQuerySchema, setCellSchema, sheetIdParamSchema,
  studentSheetIdParamSchema, transferSchema, updateColumnSchema, updateRowSchema,
  createSheetSchema,
} from "../../schemas/scoresheet/scoreSheetSchemas";
import {
  copyColumnsResultSchema, importStudentsResultSchema, okResultSchema,
  scoreColumnSchema, scoreRowSchema, scoreSheetCreatedSchema, scoreSheetListSchema, sheetFullViewSchema,
  studentSheetViewSchema, subjectWithSheetsListSchema, transferResultSchema,
} from "./scoreSheetResponses";

// ── Student-facing queries ───────────────────────────────────────────────────────────────────
// Real Android consumers (apps/android/app/src/main/java/rs/tapizlms/app/data/remote/TapizApi.kt:138,141).

export const scoreSheetStudentSubjectsContract = defineContract({
  operationId: "scoreSheetStudentSubjects",
  tags: ["scoresheet"],
  method: "get",
  path: "/student/subjects",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: subjectWithSheetsListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetStudentSheetContract = defineContract({
  operationId: "scoreSheetStudentSheet",
  tags: ["scoresheet"],
  method: "get",
  path: "/student/sheet/:sheetId",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: studentSheetIdParamSchema },
  responses: {
    200: { json: studentSheetViewSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Assistant: sheet list / CRUD ──────────────────────────────────────────────────────────────
// Real Android consumers for list/get (AssistantApi.kt:127,130).

export const scoreSheetListContract = defineContract({
  operationId: "scoreSheetList",
  tags: ["scoresheet"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: scoreSheetListQuerySchema },
  responses: {
    200: { json: scoreSheetListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetGetContract = defineContract({
  operationId: "scoreSheetGet",
  tags: ["scoresheet"],
  method: "get",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: sheetIdParamSchema },
  responses: {
    200: { json: sheetFullViewSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetCreateContract = defineContract({
  operationId: "scoreSheetCreate",
  tags: ["scoresheet"],
  method: "post",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createSheetSchema, contentType: "application/json" },
  responses: {
    201: { json: scoreSheetCreatedSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetRenameContract = defineContract({
  operationId: "scoreSheetRename",
  tags: ["scoresheet"],
  method: "patch",
  path: "/:id/rename",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: renameSheetSchema, contentType: "application/json", params: sheetIdParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetDeleteContract = defineContract({
  operationId: "scoreSheetDelete",
  tags: ["scoresheet"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: sheetIdParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetLockContract = defineContract({
  operationId: "scoreSheetLock",
  tags: ["scoresheet"],
  method: "patch",
  path: "/:id/lock",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: sheetIdParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetUnlockContract = defineContract({
  operationId: "scoreSheetUnlock",
  tags: ["scoresheet"],
  method: "patch",
  path: "/:id/unlock",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: sheetIdParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Assistant: columns ───────────────────────────────────────────────────────────────────────

export const scoreSheetAddColumnContract = defineContract({
  operationId: "scoreSheetAddColumn",
  tags: ["scoresheet"],
  method: "post",
  path: "/:id/columns",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: addColumnSchema, contentType: "application/json", params: sheetIdParamSchema },
  responses: {
    201: { json: scoreColumnSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    423: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetCopyColumnsContract = defineContract({
  operationId: "scoreSheetCopyColumns",
  tags: ["scoresheet"],
  method: "post",
  path: "/:id/copy-columns",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: copyColumnsSchema, contentType: "application/json", params: sheetIdParamSchema },
  responses: {
    200: { json: copyColumnsResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    423: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetReorderColumnsContract = defineContract({
  operationId: "scoreSheetReorderColumns",
  tags: ["scoresheet"],
  method: "post",
  path: "/:id/columns/reorder",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: reorderColumnsSchema, contentType: "application/json", params: sheetIdParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    423: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetUpdateColumnContract = defineContract({
  operationId: "scoreSheetUpdateColumn",
  tags: ["scoresheet"],
  method: "patch",
  path: "/columns/:colId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updateColumnSchema, contentType: "application/json", params: columnIdParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    423: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetDeleteColumnContract = defineContract({
  operationId: "scoreSheetDeleteColumn",
  tags: ["scoresheet"],
  method: "delete",
  path: "/columns/:colId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: columnIdParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    423: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Assistant: rows ───────────────────────────────────────────────────────────────────────────

export const scoreSheetAddRowContract = defineContract({
  operationId: "scoreSheetAddRow",
  tags: ["scoresheet"],
  method: "post",
  path: "/:id/rows",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: addRowSchema, contentType: "application/json", params: sheetIdParamSchema },
  responses: {
    201: { json: scoreRowSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    423: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetUpdateRowContract = defineContract({
  operationId: "scoreSheetUpdateRow",
  tags: ["scoresheet"],
  method: "patch",
  path: "/rows/:rowId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updateRowSchema, contentType: "application/json", params: rowIdParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    423: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetDeleteRowContract = defineContract({
  operationId: "scoreSheetDeleteRow",
  tags: ["scoresheet"],
  method: "delete",
  path: "/rows/:rowId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: rowIdParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    423: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Assistant: cells ──────────────────────────────────────────────────────────────────────────
// Real Android consumer (AssistantApi.kt:133, `PUT score-sheets/cells`).

export const scoreSheetSetCellContract = defineContract({
  operationId: "scoreSheetSetCell",
  tags: ["scoresheet"],
  method: "put",
  path: "/cells",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: setCellSchema, contentType: "application/json" },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    423: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Assistant: enrollment / transfer ────────────────────────────────────────────────────────

export const scoreSheetImportStudentsContract = defineContract({
  operationId: "scoreSheetImportStudents",
  tags: ["scoresheet"],
  method: "post",
  path: "/:id/import-students",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: sheetIdParamSchema },
  responses: {
    200: { json: importStudentsResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetTransferContract = defineContract({
  operationId: "scoreSheetTransfer",
  tags: ["scoresheet"],
  method: "post",
  path: "/transfer",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: transferSchema, contentType: "application/json" },
  responses: {
    200: { json: transferResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoreSheetContractManifest = defineContractRouter({
  prefix: "/score-sheets",
  routes: [
    scoreSheetStudentSubjectsContract,
    scoreSheetStudentSheetContract,
    scoreSheetListContract,
    scoreSheetTransferContract,
    scoreSheetSetCellContract,
    scoreSheetUpdateColumnContract,
    scoreSheetDeleteColumnContract,
    scoreSheetDeleteRowContract,
    scoreSheetUpdateRowContract,
    scoreSheetGetContract,
    scoreSheetCreateContract,
    scoreSheetRenameContract,
    scoreSheetDeleteContract,
    scoreSheetAddColumnContract,
    scoreSheetCopyColumnsContract,
    scoreSheetReorderColumnsContract,
    scoreSheetAddRowContract,
    scoreSheetImportStudentsContract,
    scoreSheetLockContract,
    scoreSheetUnlockContract,
    scoreSheetDistributionContract,
  ],
});
