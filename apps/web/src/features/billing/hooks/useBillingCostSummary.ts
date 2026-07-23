import { useQuery } from "@tanstack/react-query";
import { billingService } from "@tapizlabs/sdk/billing";

/** Faculty-manager "budget/cost" dashboard: current plan price + storage usage + license seats. */
export function useBillingCostSummary() {
  return useQuery({
    queryKey: ["fm", "billing", "cost-summary"],
    queryFn: () => billingService.getCostSummary(),
  });
}
