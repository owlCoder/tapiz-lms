import { useQuery } from "@tanstack/react-query";
import { facultyAnalyticsService } from "@tapizlabs/sdk/faculty-manager";

export function useFacultyKpi(days = 30) {
  return useQuery({
    queryKey: ["faculty-analytics", "kpi", days],
    queryFn:  () => facultyAnalyticsService.getKpi(days).then((r) => r.data),
  });
}

export function useFacultyHealthScore() {
  return useQuery({
    queryKey: ["faculty-analytics", "health-score"],
    queryFn:  () => facultyAnalyticsService.getHealthScore(),
  });
}

export function useAssistantWorkload() {
  return useQuery({
    queryKey: ["faculty-analytics", "assistant-workload"],
    queryFn:  () => facultyAnalyticsService.getAssistantWorkload().then((r) => r.data),
  });
}

export function useDepartmentComparison() {
  return useQuery({
    queryKey: ["faculty-analytics", "department-comparison"],
    queryFn:  () => facultyAnalyticsService.getDepartmentComparison().then((r) => r.data),
  });
}
