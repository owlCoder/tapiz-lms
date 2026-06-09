import { useQuery } from "@tanstack/react-query";
import { facultyAnalyticsService } from "@tapizlabs/sdk/resources/facultyManager/facultyAnalyticsService";

export function useFacultyKpi(days = 30) {
  return useQuery({
    queryKey: ["faculty-analytics", "kpi", days],
    queryFn:  () => facultyAnalyticsService.getKpi(days).then((r) => r.data),
  });
}
