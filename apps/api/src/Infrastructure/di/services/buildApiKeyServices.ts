import type { AppRepositories } from "../repositories";
import { ApiKeyService } from "../../../Application/services/apiKey/ApiKeyService";
import { IntegrationService } from "../../../Application/services/integration/IntegrationService";
import type { IApiKeyService } from "../../../Domain/services/apiKey/IApiKeyService";
import type { IIntegrationService } from "../../../Domain/services/integration/IIntegrationService";
import type { IntegrationHealthService } from "../../../Application/services/system/IntegrationHealthService";

export interface ApiKeyServices {
  apiKeyService: IApiKeyService;
  integrationService: IIntegrationService;
}

export function buildApiKeyServices(r: AppRepositories, integrationHealthService: IntegrationHealthService): ApiKeyServices {
  return {
    apiKeyService: new ApiKeyService(r.apiKeyRepo),
    integrationService: new IntegrationService(r.integrationRepo, integrationHealthService),
  };
}
