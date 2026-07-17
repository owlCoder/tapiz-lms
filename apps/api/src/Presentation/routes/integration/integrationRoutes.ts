import { Hono } from "hono";
import type { IIntegrationService } from "../../../Domain/services/integration/IIntegrationService";
import type { IApiKeyService } from "../../../Domain/services/apiKey/IApiKeyService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  integrationContractManifest,
  integrationGradesContract,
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

    integrationStudents: async (c, { query }) => {
      const ctx = c.get("apiKeyContext");
      const result = await integrationService.getStudents(ctx, query.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, integrationStudentsContract, 200, result.value);
    },
  }, { apiKeyService });

  return r;
}
