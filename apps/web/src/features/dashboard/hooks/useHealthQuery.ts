import { useQuery } from "@tanstack/react-query";
import apiClient from "../../../services/apiClient";
import type { HealthData } from "../components/card/SystemStatusCard";
import { qk } from "../../../shared/queryKeys";

export function useHealthQuery() {
  return useQuery({
    queryKey: qk.health(),
    queryFn: () => apiClient.get<HealthData>("/health").then((r) => r.data),
    staleTime: 120_000,
    refetchInterval: 120_000,
    retry: false,
  });
}
