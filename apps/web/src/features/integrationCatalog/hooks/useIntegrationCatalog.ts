import { useQuery } from "@tanstack/react-query";
import { integrationCatalogService } from "@stative/sdk/integration-catalog";

export function useIntegrationCatalog() {
  return useQuery({
    queryKey: ["integration-catalog"],
    queryFn: integrationCatalogService.list,
    staleTime: 30_000,
  });
}
