import { useQuery } from "@tanstack/react-query";
import {
  coursePreviewService,
  type CoursePreviewQuery,
  type CoursePreviewResult,
  type CoursePreviewViewerOptions,
} from "@tapizlabs/sdk/course-preview";

export function useCoursePreviewViewers(subjectId: number | null) {
  return useQuery({
    queryKey: ["course-preview", "viewers", subjectId],
    queryFn: () => coursePreviewService.viewers(subjectId!).then((response) => response.data as CoursePreviewViewerOptions),
    enabled: subjectId != null,
  });
}

export function useCoursePreview(subjectId: number | null, query: CoursePreviewQuery | null) {
  return useQuery({
    queryKey: ["course-preview", "result", subjectId, query],
    queryFn: () => coursePreviewService.preview(subjectId!, query!).then((response) => response.data as CoursePreviewResult),
    enabled: subjectId != null && query != null,
  });
}
