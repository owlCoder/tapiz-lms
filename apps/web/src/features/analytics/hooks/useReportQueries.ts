// React Query hooks for weekly and monthly attendance reports.
import { useQuery } from "@tanstack/react-query";
import { reportService } from "@tapizlabs/sdk/resources/reports/reportService";
import { qk } from "../../../shared/queryKeys";

export function useWeeklyReport() {
  return useQuery({
    queryKey: qk.reportWeekly(),
    queryFn: () => reportService.getWeekly().then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });
}

export function useMonthlyReport() {
  return useQuery({
    queryKey: qk.reportMonthly(),
    queryFn: () => reportService.getMonthly().then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });
}
