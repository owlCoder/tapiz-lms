import { useQuery } from "@tanstack/react-query";
import { billingService } from "@tapizlabs/sdk/billing";

export function useBillingUsage(boundType: "faculty" | "university" | null, boundId: number | null) {
  return useQuery({
    queryKey: ["admin", "billing", "usage", boundType, boundId],
    queryFn: () => billingService.getUsage(boundType!, boundId!),
    enabled: boundType != null && boundId != null,
  });
}
