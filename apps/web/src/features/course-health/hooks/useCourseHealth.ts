import { useQuery } from "@tanstack/react-query";
import { courseHealthService } from "@tapizlabs/sdk/course-health";

export function useCourseHealth(subjectId: number | null) {
  return useQuery({
    queryKey: ["course-health", subjectId],
    queryFn: () => courseHealthService.subject(subjectId!).then((response) => response.data),
    enabled: subjectId !== null,
  });
}
