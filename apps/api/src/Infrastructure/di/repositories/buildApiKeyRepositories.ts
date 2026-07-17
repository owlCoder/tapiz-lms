import type { Db } from "../../db/index";
import { ApiKeyRepository } from "../../repositories/apiKey/ApiKeyRepository";
import { IntegrationRepository } from "../../repositories/integration/IntegrationRepository";
import type { AppRepositories } from "../repositories";

export function buildApiKeyRepositories(
  repoDb: (name: string) => Db,
): Pick<AppRepositories, "apiKeyRepo" | "integrationRepo"> {
  return {
    apiKeyRepo: new ApiKeyRepository(repoDb("ApiKeyRepository")),
    integrationRepo: new IntegrationRepository(repoDb("IntegrationRepository")),
  };
}
