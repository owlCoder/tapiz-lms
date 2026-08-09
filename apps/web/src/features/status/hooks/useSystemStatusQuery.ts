import { useQuery } from "@tanstack/react-query";
import { systemService } from "@tapizlabs/sdk/system";
import { qk } from "../../../shared/queryKeys";

export function useSystemStatusQuery() {
  return useQuery({
    queryKey: qk.systemStatus(),
    queryFn: () => systemService.getHealthStatus().then((response) => response.data),
    staleTime: 60_000,
    refetchInterval: 60_000,
    retry: false,
  });
}

