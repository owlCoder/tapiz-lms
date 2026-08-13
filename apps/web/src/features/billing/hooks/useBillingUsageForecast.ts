import { useQuery } from "@tanstack/react-query";
import { billingService } from "@tapizlabs/sdk/billing";

export function useBillingUsageForecast(boundType: "faculty" | "university" | null, boundId: number | null) {
  const queryEnabled = boundType != null && boundId != null;
  const queryId = boundId ?? 0;
  return useQuery({
    queryKey: ["admin", "billing", "usage-forecast", boundType, queryId],
    queryFn: () => billingService.getUsageForecast(boundType ?? "university", queryId),
    enabled: queryEnabled,
  });
}
