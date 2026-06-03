import { useQuery } from "@tanstack/react-query";
import { activityLogService } from "../services/activityLogService";

export function useMyActivity(days = 7) {
  return useQuery({
    queryKey: ["activity-log", "my", days],
    queryFn: () => activityLogService.getMy(days).then((r) => r.data),
    staleTime: 30_000,
  });
}

export function useFacultyActivity(days = 7, enabled = true) {
  return useQuery({
    queryKey: ["activity-log", "faculty", days],
    queryFn: () => activityLogService.getFaculty(days).then((r) => r.data),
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
