import { useQuery } from "@tanstack/react-query";
import { storageService } from "@tapizlabs/sdk/storage";

export function useStorageStatistics() {
  return useQuery({
    queryKey: ["storage-admin", "statistics"],
    queryFn: storageService.getStatistics,
    staleTime: 60 * 1000,
  });
}
