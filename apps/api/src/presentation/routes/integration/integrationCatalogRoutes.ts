import { Hono } from "hono";
import type { IIntegrationService } from "../../../Domain/services/integration/IIntegrationService";
import { integrationCatalogContractManifest, integrationCatalogListContract } from "../../contracts/integration/integrationCatalogContracts";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";

export function createIntegrationCatalogRouter(service: IIntegrationService): Hono {
  const router = new Hono();
  mountContractRouter(router, integrationCatalogContractManifest, {
    integrationCatalogList: async (c) => {
      const result = await service.getCatalog();
      return result.ok
        ? respond(c, integrationCatalogListContract, 200, result.value)
        : sendError(c, result.error, result.statusCode);
    },
  });
  return router;
}
