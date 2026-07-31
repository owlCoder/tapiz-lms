// React Query hooks for weekly and monthly attendance reports.
import { useQuery } from "@tanstack/react-query";
import { reportService } from "@tapizlabs/sdk/reports";
import { qk } from "../../../shared/queryKeys";

// Reports are expensive to compute server-side and change slowly, so switching
// between the weekly and monthly tabs reads cache instead of refetching. The
// refresh button bypasses this with an explicit `refetch()`.
const REPORT_STALE_TIME = 5 * 60 * 1000;

export function useWeeklyReport(enabled = true) {
  return useQuery({
    queryKey: qk.reportWeekly(),
    queryFn: () => reportService.getWeekly().then((r) => r.data),
    staleTime: REPORT_STALE_TIME,
    enabled,
  });
}

export function useMonthlyReport(enabled = true) {
  return useQuery({
    queryKey: qk.reportMonthly(),
    queryFn: () => reportService.getMonthly().then((r) => r.data),
    staleTime: REPORT_STALE_TIME,
    enabled,
  });
}
