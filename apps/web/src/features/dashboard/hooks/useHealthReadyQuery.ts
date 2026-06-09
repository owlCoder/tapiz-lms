import { useQuery } from "@tanstack/react-query";
import apiClient from "@tapizlabs/sdk/client/apiClient";
import type { HealthReadyData } from "../models";
import { qk } from "../../../shared/queryKeys";

export function useHealthReadyQuery() {
  return useQuery({
    queryKey: qk.healthReady(),
    queryFn: () => apiClient.get<HealthReadyData>("/health/ready").then((r) => r.data),
    staleTime: 120_000,
    refetchInterval: 120_000,
    retry: false,
  });
}
