import { z } from "zod";
import type { ZodTypeAny } from "zod";
import type { ContractManifest, ContractSecurity, RouteContract } from "../contracts/defineContract";
import { errorEnvelopeSchema } from "../contracts/envelopes";
import { authContractManifest } from "../contracts/auth/authContracts";
import { webauthnContractManifest } from "../contracts/auth/webauthnContracts";
import { loginEventContractManifest } from "../contracts/auth/loginEventContracts";
import { draftContractManifest } from "../contracts/draft/draftContracts";
import { institutionContractManifest } from "../contracts/institution/institutionContracts";
import { newsContractManifest } from "../contracts/news/newsContracts";
import { notificationContractManifest } from "../contracts/notification/notificationContracts";
import { planContractManifest } from "../contracts/plan/planContracts";
import { todoContractManifest } from "../contracts/todo/todoContracts";
import { activityLogContractManifest } from "../contracts/activityLog/activityLogContracts";
import { officeHoursContractManifest } from "../contracts/officeHours/officeHoursContracts";
import { auditContractManifest } from "../contracts/audit/auditContracts";
import { assistantContractManifest } from "../contracts/assistant/assistantContracts";
import { licenseContractManifest } from "../contracts/license/licenseContracts";
import { reportContractManifest } from "../contracts/report/reportContracts";
import { studentContractManifest } from "../contracts/student/studentContracts";
import { sessionContractManifest } from "../contracts/session/sessionContracts";
import { oauthContractManifest } from "../contracts/oauth/oauthContracts";
import { healthContractManifest, maintenanceContractManifest } from "../contracts/system/systemContracts";
import { billingContractManifest } from "../contracts/billing/billingContracts";
import { postContractManifest } from "../contracts/post/postContracts";
import { materialContractManifest, publicMaterialContractManifest } from "../contracts/material/materialContracts";
import { flashcardContractManifest } from "../contracts/flashcard/flashcardContracts";
import { publishedFlashcardContractManifest } from "../contracts/flashcard/publishedFlashcardContracts";
import { publicFlashcardContractManifest } from "../contracts/flashcard/publicFlashcardContracts";
import { formContractManifest } from "../contracts/form/formContracts";
import { subjectContractManifest } from "../contracts/subject/subjectContracts";
import { attendanceContractManifest } from "../contracts/attendance/attendanceContracts";
import { scoreSheetContractManifest } from "../contracts/scoresheet/scoreSheetContracts";
import { bulkGradeImportContractManifest } from "../contracts/scoresheet/bulkGradeImportContracts";
import { scoresheetVersionContractManifest } from "../contracts/scoresheet/scoresheetVersionContracts";
import { documentsContractManifest } from "../contracts/documents/documentsContracts";
import { documentFoldersContractManifest } from "../contracts/documents/documentFoldersContracts";
import { decksContractManifest } from "../contracts/decks/decksContracts";
import { deckFoldersContractManifest } from "../contracts/decks/deckFoldersContracts";
import {
  facultyManagerCoreContractManifest,
  fmDepartmentContractManifest,
  fmAssistantContractManifest,
  fmStudentContractManifest,
  fmStudyProgramContractManifest,
} from "../contracts/facultyManager/facultyManagerContracts";
import { adminInstitutionContractManifest } from "../contracts/admin/adminInstitutionContracts";
import { adminUserContractManifest } from "../contracts/adminUser/adminUserContracts";
import { licenseAdminContractManifest } from "../contracts/license/licenseAdminContracts";
import { planAdminContractManifest } from "../contracts/plan/planAdminContracts";
import { bankContractManifest } from "../contracts/knowledge/bankContracts";
import { quizContractManifest } from "../contracts/knowledge/quizContracts";
import { practicalContractManifest } from "../contracts/knowledge/practicalContracts";
import { submissionContractManifest } from "../contracts/knowledge/submissionContracts";
import { tagContractManifest } from "../contracts/knowledge/tagContracts";
import { mailboxContractManifest } from "../contracts/mailbox/mailboxContracts";
import { storageSettingsContractManifest } from "../contracts/storageSettings/storageSettingsContracts";
import { examContractManifest } from "../contracts/exam/examContracts";
import { teamContractManifest } from "../contracts/team/teamContracts";
import { syllabusContractManifest } from "../contracts/syllabus/syllabusContracts";
import { apiKeyContractManifest } from "../contracts/apiKey/apiKeyContracts";
import { integrationContractManifest } from "../contracts/integration/integrationContracts";
import { departmentQuotaContractManifest } from "../contracts/admin/departmentQuotaContracts";
import { studentImportContractManifest } from "../contracts/admin/studentImportContracts";
import { departmentUsageContractManifest } from "../contracts/admin/departmentUsageContracts";
import { resourceBookingContractManifest } from "../contracts/resourceBooking/resourceBookingContracts";
import { timetableContractManifest } from "../contracts/timetable/timetableContracts";
import { agendaContractManifest } from "../contracts/agenda/agendaContracts";
import { apiContractVersionContractManifest, apiSubscriptionContractManifest } from "../contracts/apiContract/apiContractContracts";
import { dataQualityContractManifest } from "../contracts/dataQuality/dataQualityContracts";
import { apiUsageContractManifest } from "../contracts/apiUsage/apiUsageContracts";
import { webhookContractManifest } from "../contracts/webhook/webhookContracts";
import { sisSyncContractManifest } from "../contracts/sisSync/sisSyncContracts";
import { coursePreviewContractManifest } from "../contracts/coursePreview/coursePreviewContracts";
import { courseHealthContractManifest } from "../contracts/courseHealth/courseHealthContracts";
import { courseDesignContractManifest } from "../contracts/courseDesign/courseDesignContracts";
import { integrationCatalogContractManifest } from "../contracts/integration/integrationCatalogContracts";
import { academicCalendarContractManifest } from "../contracts/academicCalendar/academicCalendarContracts";
import { contentLibraryContractManifest } from "../contracts/contentLibrary/contentLibraryContracts";
import { releaseCalendarContractManifest } from "../contracts/releaseCalendar/releaseCalendarContracts";
import { mediaLibraryContractManifest } from "../contracts/media/mediaLibraryContracts";

/**
 * Source of truth = the list of imported contract manifests below. As more domains migrate
 * to contracts (see ../../../MIGRATIONPLAN.md), add their manifest here — nothing else changes.
 * Routes not yet migrated to contracts simply do not appear in the generated OpenAPI document.
 *
 * APPEND-ONLY: openapi-generator names structurally-deduplicated shared schemas (e.g. a common
 * error envelope) after the first operation it encounters them on. Inserting a manifest earlier
 * in this list (e.g. alphabetically) renames those shared models across every domain that follows
 * it, causing unrelated churn in already-generated SDK files. Always add new manifests at the end.
 */
const MANIFESTS: readonly ContractManifest[] = [
  authContractManifest,
  webauthnContractManifest,
  loginEventContractManifest,
  draftContractManifest,
  institutionContractManifest,
  newsContractManifest,
  notificationContractManifest,
  planContractManifest,
  todoContractManifest,
  activityLogContractManifest,
  officeHoursContractManifest,
  auditContractManifest,
  assistantContractManifest,
  licenseContractManifest,
  reportContractManifest,
  studentContractManifest,
  sessionContractManifest,
  oauthContractManifest,
  healthContractManifest,
  maintenanceContractManifest,
  billingContractManifest,
  postContractManifest,
  materialContractManifest,
  publicMaterialContractManifest,
  flashcardContractManifest,
  publishedFlashcardContractManifest,
  publicFlashcardContractManifest,
  formContractManifest,
  subjectContractManifest,
  attendanceContractManifest,
  scoreSheetContractManifest,
  bulkGradeImportContractManifest,
  scoresheetVersionContractManifest,
  documentsContractManifest,
  documentFoldersContractManifest,
  decksContractManifest,
  deckFoldersContractManifest,
  facultyManagerCoreContractManifest,
  fmDepartmentContractManifest,
  fmAssistantContractManifest,
  fmStudentContractManifest,
  fmStudyProgramContractManifest,
  adminInstitutionContractManifest,
  adminUserContractManifest,
  licenseAdminContractManifest,
  planAdminContractManifest,
  bankContractManifest,
  quizContractManifest,
  practicalContractManifest,
  submissionContractManifest,
  tagContractManifest,
  mailboxContractManifest,
  storageSettingsContractManifest,
  examContractManifest,
  teamContractManifest,
  syllabusContractManifest,
  apiKeyContractManifest,
  integrationContractManifest,
  departmentQuotaContractManifest,
  studentImportContractManifest,
  departmentUsageContractManifest,
  resourceBookingContractManifest,
  timetableContractManifest,
  agendaContractManifest,
  apiContractVersionContractManifest,
  apiSubscriptionContractManifest,
  dataQualityContractManifest,
  apiUsageContractManifest,
  webhookContractManifest,
  sisSyncContractManifest,
  coursePreviewContractManifest,
  courseHealthContractManifest,
  courseDesignContractManifest,
  integrationCatalogContractManifest,
  academicCalendarContractManifest,
  contentLibraryContractManifest,
  releaseCalendarContractManifest,
  mediaLibraryContractManifest,
];

/** Hono's `:param` path syntax → OpenAPI's `{param}`. */
function toOpenApiPath(honoPath: string): string {
  return honoPath.replace(/:([A-Za-z0-9_]+)/g, "{$1}");
}

function fullPath(manifest: ContractManifest, contract: RouteContract): string {
  const joined = `${manifest.prefix}${contract.path}`.replace(/\/+/g, "/");
  // Hono registers `app.route(prefix, router)` + `router.get("/", ...)` as exactly
  // `prefix` (no trailing slash); the OpenAPI path must match what Hono actually
  // serves, or generated SDK clients request a path Hono 404s on.
  return joined.length > 1 && joined.endsWith("/") ? joined.slice(0, -1) : joined;
}

function pathParamNames(honoPath: string): string[] {
  return [...honoPath.matchAll(/:([A-Za-z0-9_]+)/g)].map((m) => m[1]);
}

/**
 * `z.toJSONSchema` emits `anyOf` for `z.union(...)`. Our unions (e.g. `loginResultSchema`) use
 * mutually-exclusive discriminator literals per branch, so `oneOf` ("exactly one branch
 * matches") is the accurate OpenAPI semantics — `anyOf` would also accept a payload matching
 * zero or multiple branches under structurally permissive consumers. Rewrite top-level only;
 * nested unions are rare in this codebase and can be addressed if/when they appear.
 */
function toJsonSchema(schema: ZodTypeAny): Record<string, unknown> {
  const json = z.toJSONSchema(schema, { target: "openapi-3.0" }) as Record<string, unknown>;
  if ("anyOf" in json) {
    const { anyOf, ...rest } = json;
    return { ...rest, oneOf: anyOf };
  }
  return json;
}

function securityFor(security: ContractSecurity): { security?: unknown[]; "x-tapiz-roles"?: string[] } {
  switch (security.type) {
    case "none":
      return {};
    case "optionalBearer":
      return { security: [{ bearerAuth: [] }, {}] };
    case "bearer":
      return { security: [{ bearerAuth: [] }], "x-tapiz-roles": security.roles };
    case "basic":
      return { security: [{ basicAuth: [] }] };
    case "requiredHeader":
      return { security: [{ [`header_${security.name}`]: [] }] };
    case "apiKey":
      return { security: [{ apiKeyAuth: [] }] };
  }
}

function buildParameters(contract: RouteContract): unknown[] {
  const params: unknown[] = [];

  if (contract.request.params) {
    const names = pathParamNames(contract.path);
    const shape = (contract.request.params as unknown as { shape?: Record<string, ZodTypeAny> }).shape ?? {};
    for (const name of names) {
      const fieldSchema = shape[name];
      params.push({
        name,
        in: "path",
        required: true,
        schema: fieldSchema ? toJsonSchema(fieldSchema) : { type: "string" },
      });
    }
  }

  if (contract.request.query) {
    const shape = (contract.request.query as unknown as { shape?: Record<string, ZodTypeAny> }).shape ?? {};
    for (const [name, fieldSchema] of Object.entries(shape)) {
      params.push({ name, in: "query", required: !fieldSchema.isOptional(), schema: toJsonSchema(fieldSchema) });
    }
  }

  if (contract.request.headers) {
    const shape = (contract.request.headers as unknown as { shape?: Record<string, ZodTypeAny> }).shape ?? {};
    for (const [name, fieldSchema] of Object.entries(shape)) {
      params.push({ name, in: "header", required: !fieldSchema.isOptional(), schema: toJsonSchema(fieldSchema) });
    }
  }

  if (contract.request.cookies) {
    const shape = (contract.request.cookies as unknown as { shape?: Record<string, ZodTypeAny> }).shape ?? {};
    for (const [name, fieldSchema] of Object.entries(shape)) {
      params.push({ name, in: "cookie", required: !fieldSchema.isOptional(), schema: toJsonSchema(fieldSchema) });
    }
  }

  return params;
}

function buildRequestBody(contract: RouteContract): unknown | undefined {
  if (!contract.request.body) return undefined;
  const contentType = contract.request.contentType ?? "application/json";
  return {
    required: true,
    content: {
      [contentType]: { schema: toJsonSchema(contract.request.body) },
    },
  };
}

/** Every application response echoes the request correlation id from middleware. */
const correlationResponseHeaders = {
  "X-Request-ID": {
    description: "Correlation id for support and server-log lookup.",
    schema: { type: "string", minLength: 1, maxLength: 128 },
  },
};

function buildResponses(contract: RouteContract): Record<string, unknown> {
  const responses: Record<string, unknown> = {};

  for (const [status, descriptor] of Object.entries(contract.responses)) {
    if ("json" in descriptor) {
      responses[status] = {
        description: status.startsWith("2") ? "Success" : "Error",
        headers: correlationResponseHeaders,
        content: { "application/json": { schema: toJsonSchema(descriptor.json) } },
      };
    } else if ("binary" in descriptor) {
      responses[status] = {
        description: "Binary content",
        headers: correlationResponseHeaders,
        content: { [descriptor.contentType ?? "application/octet-stream"]: { schema: { type: "string", format: "binary" } } },
      };
    } else if ("stream" in descriptor) {
      responses[status] = {
        description: "Streamed content",
        headers: correlationResponseHeaders,
        content: { [descriptor.contentType ?? "application/octet-stream"]: { schema: { type: "string", format: "binary" } } },
      };
    } else if ("html" in descriptor) {
      responses[status] = { description: "HTML content", headers: correlationResponseHeaders, content: { "text/html": { schema: { type: "string" } } } };
    } else if ("redirect" in descriptor) {
      responses[status] = { description: "Redirect", headers: correlationResponseHeaders };
    } else if ("headers" in descriptor) {
      responses[status] = { description: "Headers-only response", headers: correlationResponseHeaders, content: { [descriptor.contentType ?? "application/json"]: { schema: toJsonSchema(descriptor.headers) } } };
    } else if ("empty" in descriptor) {
      responses[status] = { description: "No content", headers: correlationResponseHeaders };
    }
  }

  // These routers are runtime-gated as a unit while their database migration is unavailable.
  // Keep the generated contract honest without changing the enabled-route response baseline.
  if ((contract.tags.includes("timetable") || contract.tags.includes("resourceBooking")) && !responses["503"]) {
    responses["503"] = {
      description: "Feature temporarily unavailable",
      headers: correlationResponseHeaders,
      content: { "application/json": { schema: toJsonSchema(errorEnvelopeSchema) } },
    };
  }

  return responses;
}

function buildOperation(contract: RouteContract): Record<string, unknown> {
  const parameters = buildParameters(contract);
  const requestBody = buildRequestBody(contract);

  return {
    operationId: contract.operationId,
    tags: contract.tags,
    ...securityFor(contract.security),
    "x-tapiz-clients": contract.clientTargets,
    ...(parameters.length > 0 ? { parameters } : {}),
    ...(requestBody ? { requestBody } : {}),
    responses: buildResponses(contract),
  };
}

function buildPaths(manifests: readonly ContractManifest[]): Record<string, Record<string, unknown>> {
  const paths: Record<string, Record<string, unknown>> = {};
  const seenRoutes = new Set<string>();
  const seenOperationIds = new Set<string>();

  for (const manifest of manifests) {
    for (const contract of manifest.routes) {
      const routeKey = `${contract.method.toUpperCase()} ${fullPath(manifest, contract)}`;
      if (seenRoutes.has(routeKey)) {
        throw new Error(`buildOpenApiDocument: duplicate method+path in contracts: ${routeKey}`);
      }
      seenRoutes.add(routeKey);

      if (seenOperationIds.has(contract.operationId)) {
        throw new Error(`buildOpenApiDocument: duplicate operationId in contracts: ${contract.operationId}`);
      }
      seenOperationIds.add(contract.operationId);

      const openApiPath = toOpenApiPath(fullPath(manifest, contract));
      if (!paths[openApiPath]) paths[openApiPath] = {};
      paths[openApiPath][contract.method] = buildOperation(contract);
    }
  }

  return paths;
}

export function buildOpenApiDocument(apiVersion: string, serverUrl?: string): Record<string, unknown> {
  const paths = buildPaths(MANIFESTS);

  return {
    openapi: "3.0.3",
    info: {
      title: "Tapiz REST API",
      version: apiVersion,
      description: "Auto-generated OpenAPI from contract manifests (apps/api/src/presentation/contracts).",
    },
    servers: [{ url: serverUrl ?? "/api" }],
    paths,
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
        basicAuth: { type: "http", scheme: "basic" },
        apiKeyAuth: { type: "http", scheme: "bearer", bearerFormat: "API key", description: "Machine-to-machine API key (tp_live_...)" },
      },
    },
  };
}
