import { useQuery } from "@tanstack/react-query";
import { planService } from "@tapizlabs/sdk/resources/plan/planService";

export function usePlanCatalog() {
  return useQuery({
    queryKey: ["plan-catalog"],
    queryFn: planService.getPlanCatalog,
    staleTime: 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}
