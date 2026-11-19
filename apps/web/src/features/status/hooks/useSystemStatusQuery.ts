import { useQuery } from "@tanstack/react-query";
import { systemService } from "@tapizlabs/sdk/system";
import { qk } from "../../../shared/queryKeys";

export function useSystemStatusQuery(options: { enabled?: boolean; poll?: boolean } = {}) {
  return useQuery({
    queryKey: qk.systemStatus(),
    queryFn: () => systemService.getHealthStatus().then((response) => response.data),
    staleTime: 60_000,
    enabled: options.enabled ?? true,
    refetchInterval: (options.poll ?? true) ? 60_000 : false,
    retry: false,
  });
}

