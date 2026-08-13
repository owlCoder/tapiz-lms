import { useQuery } from "@tanstack/react-query";
import { billingService } from "@tapizlabs/sdk/billing";

export function useBillingUsage(boundType: "faculty" | "university" | null, boundId: number | null) {
  const queryEnabled = boundType != null && boundId != null;
  const queryId = boundId ?? 0;
  return useQuery({
    queryKey: ["admin", "billing", "usage", boundType, queryId],
    queryFn: () => billingService.getUsage(boundType ?? "university", queryId),
    enabled: queryEnabled,
  });
}
