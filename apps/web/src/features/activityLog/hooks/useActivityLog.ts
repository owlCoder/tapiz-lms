import { useQuery } from "@tanstack/react-query";
import { activityLogService } from "@tapizlabs/sdk/resources/activityLog/activityLogService";

export function useMyActivity(days = 7, page = 1, limit = 5) {
  return useQuery({
    queryKey: ["activity-log", "my", days, page, limit],
    queryFn: () => activityLogService.getMy(days, page, limit).then((r) => r.data),
    staleTime: 30_000,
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

export function useSubjectActivity(subjectId: number, days = 7) {
  return useQuery({
    queryKey: ["activity-log", "subject", subjectId, days],
    queryFn: () => activityLogService.getBySubject(subjectId, days).then((r) => r.data),
    enabled: subjectId > 0,
    staleTime: 30_000,
  });
}
