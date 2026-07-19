import { useQuery } from "@tanstack/react-query";
import { billingService } from "@tapizlabs/sdk/billing";

export function useBillingUsageForecast(boundType: "faculty" | "university" | null, boundId: number | null) {
  return useQuery({
    queryKey: ["admin", "billing", "usage-forecast", boundType, boundId],
    queryFn: () => billingService.getUsageForecast(boundType!, boundId!),
    enabled: boundType != null && boundId != null,
  });
}
