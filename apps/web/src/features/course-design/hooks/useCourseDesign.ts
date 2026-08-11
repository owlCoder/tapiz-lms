import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { courseDesignService, type CourseDesignPlan } from "@tapizlabs/sdk/course-design";

const key = (subjectId: number | null) => ["course-design", subjectId] as const;

export function useCourseDesign(subjectId: number | null) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: key(subjectId),
    queryFn: () => courseDesignService.get(subjectId!).then((response) => response.data),
    enabled: subjectId !== null,
  });
  const update = (data: Awaited<ReturnType<typeof courseDesignService.get>>["data"]) => client.setQueryData(key(subjectId), data);
  const saveDraft = useMutation({ mutationFn: ({ version, plan }: { version: number; plan: CourseDesignPlan }) => courseDesignService.saveDraft(subjectId!, version, plan).then((response) => response.data), onSuccess: update });
  const discardDraft = useMutation({ mutationFn: () => courseDesignService.discardDraft(subjectId!).then((response) => response.data), onSuccess: update });
  const publish = useMutation({ mutationFn: () => courseDesignService.publish(subjectId!).then((response) => response.data), onSuccess: update });
  return { query, saveDraft, discardDraft, publish };
}
