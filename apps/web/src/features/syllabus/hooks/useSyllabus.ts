import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { syllabusService } from "@tapizlabs/sdk/syllabus";
import type { CreateSyllabusWeekPayload, UpdateSyllabusWeekPayload } from "@tapizlabs/sdk/syllabus";

export const syllabusKeys = {
  bySubject: (subjectId: number) => ["syllabus", "subject", subjectId] as const,
};

export function useSyllabusWeeks(subjectId: number | null) {
  return useQuery({
    queryKey: syllabusKeys.bySubject(subjectId!),
    queryFn: () => syllabusService.list(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

function useInvalidateSyllabus(subjectId: number) {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: syllabusKeys.bySubject(subjectId) });
}

export function useCreateSyllabusWeek(subjectId: number) {
  const invalidate = useInvalidateSyllabus(subjectId);
  return useMutation({
    mutationFn: (payload: CreateSyllabusWeekPayload) => syllabusService.create(subjectId, payload),
    onSuccess: invalidate,
  });
}

export function useUpdateSyllabusWeek(subjectId: number) {
  const invalidate = useInvalidateSyllabus(subjectId);
  return useMutation({
    mutationFn: ({ weekId, payload }: { weekId: number; payload: UpdateSyllabusWeekPayload }) =>
      syllabusService.update(weekId, payload),
    onSuccess: invalidate,
  });
}

export function useDeleteSyllabusWeek(subjectId: number) {
  const invalidate = useInvalidateSyllabus(subjectId);
  return useMutation({
    mutationFn: (weekId: number) => syllabusService.delete(weekId),
    onSuccess: invalidate,
  });
}
