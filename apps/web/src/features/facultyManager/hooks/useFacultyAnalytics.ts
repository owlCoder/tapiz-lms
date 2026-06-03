import { useQuery } from "@tanstack/react-query";
import { facultyAnalyticsService } from "../services/facultyAnalyticsService";

export function useFacultyKpi(days = 30) {
  return useQuery({
    queryKey: ["faculty-analytics", "kpi", days],
    queryFn:  () => facultyAnalyticsService.getKpi(days).then((r) => r.data),
  });
}
