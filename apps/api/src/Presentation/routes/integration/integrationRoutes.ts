import { Hono } from "hono";
import type { IIntegrationService } from "../../../Domain/services/integration/IIntegrationService";
import type { IApiKeyService } from "../../../Domain/services/apiKey/IApiKeyService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { stringifyCsv } from "../../../shared/csv";
import {
  integrationContractManifest,
  integrationGradesContract,
  integrationGradesExportContract,
  integrationStudentsContract,
} from "../../contracts/integration/integrationContracts";

export function createIntegrationRouter(integrationService: IIntegrationService, apiKeyService: IApiKeyService): Hono {
  const r = new Hono();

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
  }, { apiKeyService });

  return r;
}
