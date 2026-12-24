import { useQuery } from "@tanstack/react-query";
import { activityLogService } from "@tapizlabs/sdk/activity-log";

export function useMyActivity(days = 7, page = 1, limit = 5, enabled = true) {
  return useQuery({
    queryKey: ["activity-log", "my", days, page, limit],
    queryFn: () => activityLogService.getMy(days, page, limit).then((r) => r.data),
    staleTime: 30_000,
    enabled,
  });
}

export function useFacultyActivity(days = 7, page = 1, limit = 5, enabled = true) {
  return useQuery({
    queryKey: ["activity-log", "faculty", days, page, limit],
    queryFn: () => activityLogService.getFaculty(days, page, limit).then((r) => r.data),
    staleTime: 30_000,
    enabled,
  });
}
