import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../../shared/queryKeys";
import { practicalService } from "@tapizlabs/sdk/knowledge";

/** Cross-subject grading queue: every ungraded practical submission across all activities the current assistant owns, oldest submission first (server-sorted). */
export function useGradingQueue() {
  return useQuery({
    queryKey: qk.gradingQueue(),
    queryFn: () => practicalService.getGradingQueue().then((response) => response.data),
  });
}
