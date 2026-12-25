import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  calendarCategoryKeyParamSchema,
  calendarFacultyYearQuerySchema,
  calendarIdParamSchema,
  calendarScopeQuerySchema,
  academicCalendarCategoryCreateSchema,
  academicCalendarCategoryPatchSchema,
  academicCalendarCopySchema,
  academicCalendarImportSchema,
  academicPeriodCreateSchema,
  academicPeriodPatchSchema,
  blackoutCreateSchema,
  blackoutPatchSchema,
} from "../../schemas/academicCalendar/academicCalendarSchemas";
import {
  academicCalendarCategoryResponseSchema,
  academicCalendarResponseSchema,
  academicPeriodResponseSchema,
  blackoutResponseSchema,
} from "./academicCalendarResponses";
const manage = {
  type: "bearer" as const,
  roles: ["faculty_manager" as const, "super_admin" as const],
};
const read = {
  type: "bearer" as const,
  roles: [
    "student" as const,
    "assistant" as const,
    "faculty_manager" as const,
    "super_admin" as const,
  ],
};
export const academicCalendarListContract = defineContract({
  operationId: "academicCalendarList",
  tags: ["academicCalendar"],
  method: "get",
  path: "/",
  security: read,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: calendarScopeQuerySchema },
  responses: withErrors(
    { 200: { json: academicCalendarResponseSchema } },
    [400, 401, 403, 500],
  ),
});
export const academicPeriodCreateContract = defineContract({
  operationId: "academicPeriodCreate",
  tags: ["academicCalendar"],
  method: "post",
  path: "/periods",
  security: manage,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {
    body: academicPeriodCreateSchema,
    contentType: "application/json",
  },
  responses: withErrors(
    { 201: { json: academicPeriodResponseSchema } },
    [400, 401, 403, 409, 500],
  ),
});
export const academicPeriodPatchContract = defineContract({
  operationId: "academicPeriodPatch",
  tags: ["academicCalendar"],
  method: "patch",
  path: "/periods/:id",
  security: manage,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {
    params: calendarIdParamSchema,
    body: academicPeriodPatchSchema,
    contentType: "application/json",
  },
  responses: withErrors(
    { 200: { json: academicPeriodResponseSchema } },
    [400, 401, 403, 404, 409, 500],
  ),
});
export const academicPeriodDeleteContract = defineContract({
  operationId: "academicPeriodDelete",
  tags: ["academicCalendar"],
  method: "delete",
  path: "/periods/:id",
  security: manage,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: calendarIdParamSchema },
  responses: withErrors({ 204: { empty: true } }, [401, 403, 404, 500]),
});
export const academicBlackoutCreateContract = defineContract({
  operationId: "academicBlackoutCreate",
  tags: ["academicCalendar"],
  method: "post",
  path: "/blackouts",
  security: manage,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: blackoutCreateSchema, contentType: "application/json" },
  responses: withErrors(
    { 201: { json: blackoutResponseSchema } },
    [400, 401, 403, 409, 500],
  ),
});
export const academicBlackoutPatchContract = defineContract({
  operationId: "academicBlackoutPatch",
  tags: ["academicCalendar"],
  method: "patch",
  path: "/blackouts/:id",
  security: manage,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {
    params: calendarIdParamSchema,
    body: blackoutPatchSchema,
    contentType: "application/json",
  },
  responses: withErrors(
    { 200: { json: blackoutResponseSchema } },
    [400, 401, 403, 404, 409, 500],
  ),
});
export const academicBlackoutDeleteContract = defineContract({
  operationId: "academicBlackoutDelete",
  tags: ["academicCalendar"],
  method: "delete",
  path: "/blackouts/:id",
  security: manage,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: calendarIdParamSchema },
  responses: withErrors({ 204: { empty: true } }, [401, 403, 404, 500]),
});
export const academicCalendarCategoriesContract = defineContract({
  operationId: "academicCalendarCategories",
  tags: ["academicCalendar"],
  method: "get",
  path: "/categories",
  security: read,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { query: calendarFacultyYearQuerySchema.pick({ facultyId: true }) },
  responses: withErrors(
    { 200: { json: academicCalendarCategoryResponseSchema.array() } },
    [400, 401, 403, 500],
  ),
});
export const academicCalendarCategoryCreateContract = defineContract({
  operationId: "academicCalendarCategoryCreate",
  tags: ["academicCalendar"],
  method: "post",
  path: "/categories",
  security: manage,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {
    body: academicCalendarCategoryCreateSchema,
    contentType: "application/json",
  },
  responses: withErrors(
    { 201: { json: academicCalendarCategoryResponseSchema } },
    [400, 401, 403, 500],
  ),
});
export const academicCalendarCategoryPatchContract = defineContract({
  operationId: "academicCalendarCategoryPatch",
  tags: ["academicCalendar"],
  method: "patch",
  path: "/categories/:key",
  security: manage,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {
    params: calendarCategoryKeyParamSchema,
    query: calendarFacultyYearQuerySchema.pick({ facultyId: true }),
    body: academicCalendarCategoryPatchSchema,
    contentType: "application/json",
  },
  responses: withErrors(
    { 200: { json: academicCalendarCategoryResponseSchema } },
    [400, 401, 403, 404, 500],
  ),
});
export const academicCalendarCategoryDeleteContract = defineContract({
  operationId: "academicCalendarCategoryDelete",
  tags: ["academicCalendar"],
  method: "delete",
  path: "/categories/:key",
  security: manage,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {
    params: calendarCategoryKeyParamSchema,
    query: calendarFacultyYearQuerySchema.pick({ facultyId: true }),
  },
  responses: withErrors({ 204: { empty: true } }, [400, 401, 403, 404, 500]),
});
export const academicCalendarCsvExportContract = defineContract({
  operationId: "academicCalendarCsvExport",
  tags: ["academicCalendar"],
  method: "get",
  path: "/export.csv",
  security: manage,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { query: calendarFacultyYearQuerySchema },
  responses: withErrors(
    { 200: { binary: true, contentType: "text/csv; charset=utf-8" } },
    [400, 401, 403, 404, 500],
  ),
});
export const academicCalendarPdfExportContract = defineContract({
  operationId: "academicCalendarPdfExport",
  tags: ["academicCalendar"],
  method: "get",
  path: "/export.pdf",
  security: read,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { query: calendarFacultyYearQuerySchema },
  responses: withErrors(
    { 200: { binary: true, contentType: "application/pdf" } },
    [400, 401, 403, 500],
  ),
});
export const academicCalendarCsvImportContract = defineContract({
  operationId: "academicCalendarCsvImport",
  tags: ["academicCalendar"],
  method: "post",
  path: "/import.csv",
  security: manage,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {
    body: academicCalendarImportSchema,
    contentType: "application/json",
  },
  responses: withErrors(
    { 200: { json: academicCalendarResponseSchema } },
    [400, 401, 403, 409, 500],
  ),
});
export const academicCalendarCopyContract = defineContract({
  operationId: "academicCalendarCopy",
  tags: ["academicCalendar"],
  method: "post",
  path: "/copy-template",
  security: manage,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {
    body: academicCalendarCopySchema,
    contentType: "application/json",
  },
  responses: withErrors(
    { 200: { json: academicCalendarResponseSchema } },
    [400, 401, 403, 409, 500],
  ),
});
export const academicCalendarPeriodCreateContract =
  academicPeriodCreateContract;
export const academicCalendarPeriodPatchContract = academicPeriodPatchContract;
export const academicCalendarPeriodDeleteContract =
  academicPeriodDeleteContract;
export const academicCalendarBlackoutCreateContract =
  academicBlackoutCreateContract;
export const academicCalendarContractManifest = defineContractRouter({
  prefix: "/academic-calendar",
  routes: [
    academicCalendarListContract,
    academicPeriodCreateContract,
    academicPeriodPatchContract,
    academicPeriodDeleteContract,
    academicBlackoutCreateContract,
    academicBlackoutPatchContract,
    academicBlackoutDeleteContract,
    academicCalendarCategoriesContract,
    academicCalendarCategoryCreateContract,
    academicCalendarCategoryPatchContract,
    academicCalendarCategoryDeleteContract,
    academicCalendarCsvExportContract,
    academicCalendarPdfExportContract,
    academicCalendarCsvImportContract,
    academicCalendarCopyContract,
  ],
});
