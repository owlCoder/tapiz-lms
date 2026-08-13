import { Hono } from "hono";
import type { IIntegrationService } from "../../../Domain/services/integration/IIntegrationService";
import type { IApiKeyService } from "../../../Domain/services/apiKey/IApiKeyService";
import type { IApiContractService } from "../../../Domain/services/apiContract/IApiContractService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { stringifyCsv } from "../../../shared/csv";
import {
  integrationContractManifest,
  integrationGradesContract,
  integrationGradesExportContract,
  integrationStudentsContract,
  integrationChangelogContract,
} from "../../contracts/integration/integrationContracts";
import type { IApiUsageService } from "../../../Domain/services/apiUsage/IApiUsageService";

export function createIntegrationRouter(integrationService: IIntegrationService, apiKeyService: IApiKeyService, apiContractService: IApiContractService, apiUsageService?: IApiUsageService): Hono {
  const r = new Hono();

  if (apiUsageService) {
    const routesBySuffix = [...integrationContractManifest.routes]
      .sort((a, b) => b.path.length - a.path.length)
      .map((route) => ({ suffix: route.path, operationId: route.operationId }));
    r.use("*", async (c, next) => {
      const startedAt = performance.now();
      try {
        await next();
      } finally {
        const context = c.get("apiKeyContext");
        if (!context) return;
        // Hono exposes the path without query parameters; only this local suffix is used to
        // resolve the contract operationId and is never sent to Valkey/PostgreSQL.
        const pathname = c.req.path;
        const matched = routesBySuffix.find((route) => pathname.endsWith(route.suffix));
        // Never persist an ad-hoc URL label. Usage dimensions are intentionally limited to
        // operationIds declared by the integration contract manifest.
        if (!matched) return;
        const status = c.res.status;
        const statusClass = status >= 500 ? "5xx" : status >= 400 ? "4xx" : status >= 300 ? "3xx" : "2xx" as const;
        const elapsedMs = Math.max(0, Math.round(performance.now() - startedAt));
        void apiUsageService.record({
          apiKeyId: context.apiKeyId,
          universityId: context.universityId,
          facultyId: context.facultyId,
          bucketStart: new Date(),
          operationId: matched.operationId,
          statusClass,
          requestCount: 1,
          latencySumMs: elapsedMs,
          latencyMaxMs: elapsedMs,
        });
      }
    });
  }

  mountContractRouter(r, integrationContractManifest, {
    integrationGrades: async (c, { query }) => {
      const ctx = c.get("apiKeyContext");
      const result = await integrationService.getGrades(ctx, query.subjectId, query.studentId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, integrationGradesContract, 200, result.value);
    },

    integrationGradesExport: async (c, { query }) => {
      const ctx = c.get("apiKeyContext");
      const result = await integrationService.getGrades(ctx, query.subjectId, query.studentId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      const header = ["studentIndex", "firstName", "lastName", "subjectName", "columnName", "value"];
      const rows = result.value.map((g) => [
        String(g.studentIndexNumber),
        g.studentFirstName,
        g.studentLastName,
        g.subjectName,
        g.columnName,
        g.value ?? "",
      ]);
      const csv = stringifyCsv([header, ...rows]);
      return respond(c, integrationGradesExportContract, 200, {
        body: csv,
        contentDisposition: `attachment; filename="grades-subject-${query.subjectId}.csv"`,
      });
    },

    integrationStudents: async (c, { query }) => {
      const ctx = c.get("apiKeyContext");
      const result = await integrationService.getStudents(ctx, query.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, integrationStudentsContract, 200, result.value);
    },

    integrationChangelog: async (c) => {
      const result = await apiContractService.changelog();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      const serialized = result.value.map((version) => ({
        id: version.id, slug: version.slug, version: version.version, status: version.status,
        releaseAt: version.releaseAt.toISOString(), deprecationAt: version.deprecationAt?.toISOString() ?? null,
        sunsetAt: version.sunsetAt?.toISOString() ?? null, migrationUrl: version.migrationUrl, notes: version.notes,
        createdAt: version.createdAt.toISOString(), updatedAt: version.updatedAt.toISOString(),
        changes: version.changes.map((change) => ({ ...change, createdAt: change.createdAt.toISOString() })),
      }));
      return respond(c, integrationChangelogContract, 200, serialized);
    },
  }, { apiKeyService });

  return r;
}
