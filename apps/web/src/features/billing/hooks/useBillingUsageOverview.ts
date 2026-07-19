import { useQuery } from "@tanstack/react-query";
import { billingService } from "@tapizlabs/sdk/billing";

export function useBillingUsageOverview() {
  return useQuery({
    queryKey: ["admin", "billing", "usage-overview"],
    queryFn: () => billingService.getUsageOverview(),
  });
}
