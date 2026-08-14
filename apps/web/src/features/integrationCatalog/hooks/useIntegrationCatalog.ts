import { useQuery } from "@tanstack/react-query";
import { integrationCatalogService } from "@tapizlabs/sdk/integration-catalog";

export function useIntegrationCatalog() {
  return useQuery({
    queryKey: ["integration-catalog"],
    queryFn: integrationCatalogService.list,
    staleTime: 30_000,
  });
}
