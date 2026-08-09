import { useQuery } from "@tanstack/react-query";
import { systemService } from "@tapizlabs/sdk/system";
import type { HealthReadyData } from "../models";
import { qk } from "../../../shared/queryKeys";

export function useHealthReadyQuery() {
  return useQuery({
    queryKey: qk.healthReady(),
    queryFn: () => systemService.getHealthReady().then((r) => r.data as HealthReadyData),
    staleTime: 120_000,
    refetchInterval: 120_000,
    retry: false,
  });
}
