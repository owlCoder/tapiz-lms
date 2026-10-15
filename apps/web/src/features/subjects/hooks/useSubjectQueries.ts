// React Query hooks for subject data and enroll/activate mutations.
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { SubjectAssistant, subjectService } from "@tapizlabs/sdk/subjects";
import { qk } from "../../../shared/queryKeys";
import { AvailableStudentFilters } from "../../../shared/types/studentFilters";
import type { Subject } from "../../../shared/models/Subject";

/** Assistant's own subjects. Pass `enabled: false` where the same component also serves students. */
export function useMySubjects(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: qk.subjectsMy(),
    queryFn: () => subjectService.getMy().then((r) => r.data),
    staleTime: 10 * 60 * 1000,
    enabled: options.enabled ?? true,
  });
}

export function useInactiveSubjects() {
  return useQuery({
    queryKey: qk.subjectsMyInactive(),
    queryFn: () => subjectService.getInactive().then((r) => r.data),
    staleTime: 10 * 60 * 1000,
  });
}

/** Student's enrolled subjects. Pass `enabled: false` where the same component also serves assistants. */
export function useEnrolledSubjects(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: qk.subjectsEnrolled(),
    queryFn: () => subjectService.getEnrolled().then((r) => r.data),
    staleTime: 10 * 60 * 1000,
    enabled: options.enabled ?? true,
  });
}

export function useSubjectStudents(subjectId: number | null) {
  return useQuery({
    queryKey: qk.subjectStudents(subjectId!),
    queryFn: () => subjectService.getStudents(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAvailableStudents(
  subjectId: number | null,
  page: number,
  limit: number = 10,
  filters: AvailableStudentFilters = {}
) {
  return useQuery({
    queryKey: qk.availableStudents(subjectId!, page, limit, filters),
    queryFn: () => subjectService.getAvailableStudents(subjectId!, page, limit, filters),
    enabled: !!subjectId,
    placeholderData: keepPreviousData,
  });
}

export function useAllAssistants() {
  return useQuery({
    queryKey: qk.allAssistants(),
    queryFn: () => subjectService.getAllAssistants().then((r) => r.data),
    staleTime: 30 * 60 * 1000,
  });
}

export function useSubjectAssistants(subjectId: number | null) {
  return useQuery({
    queryKey: qk.subjectAssistants(subjectId!),
    queryFn: () => subjectService.getAssistants(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 5 * 60 * 1000,
  });
}

export function useSubjectStorageUsage(subjectId: number | null) {
  return useQuery({
    queryKey: qk.subjectStorageUsage(subjectId!),
    queryFn: () => subjectService.getStorageUsage(subjectId!),
    enabled: subjectId !== null,
    staleTime: 2 * 60 * 1000,
  });
}

export function useAddAssistant(subjectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (email: string) => {
      const found = await subjectService.searchAssistantByEmail(email);
      if (!found) throw new Error("NOT_FOUND");
      await subjectService.addAssistant(subjectId, found.id);
      return found;
    },
    onSuccess: (found) => {
      // Optimistic write for instant UI
      qc.setQueryData<SubjectAssistant[]>(
        qk.subjectAssistants(subjectId),
        (prev = []) => [...prev, { ...found, isOwner: false }]
      );
      // Then sync with server
      qc.invalidateQueries({ queryKey: qk.subjectAssistants(subjectId) });
    },
  });
}

export function useRemoveAssistant(subjectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assistantId: number) =>
      subjectService.removeAssistant(subjectId, assistantId),
    onSuccess: (_, assistantId) => {
      qc.setQueryData<SubjectAssistant[]>(
        qk.subjectAssistants(subjectId),
        (prev = []) => prev.filter((a) => a.id !== assistantId)
      );
    },
  });
}

export function useActivateSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (subjectId: number) => subjectService.activate(subjectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.subjectsMy() });
      qc.invalidateQueries({ queryKey: qk.subjectsMyInactive() });
    },
  });
}

export function useDeactivateSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (subjectId: number) => subjectService.deactivate(subjectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.subjectsMy() });
      qc.invalidateQueries({ queryKey: qk.subjectsMyInactive() });
    },
  });
}

export function useEnrollStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ subjectId, studentId }: { subjectId: number; studentId: number }) =>
      subjectService.enroll(subjectId, studentId),
    onSuccess: (_data, { subjectId }) => {
      qc.invalidateQueries({ queryKey: qk.subjectStudents(subjectId) });
    },
  });
}

export function useUnenrollStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ subjectId, studentId }: { subjectId: number; studentId: number }) =>
      subjectService.unenroll(subjectId, studentId),
    onSuccess: (_data, { subjectId }) => {
      qc.invalidateQueries({ queryKey: qk.subjectStudents(subjectId) });
    },
  });
}

export function useBrowsableSubjects() {
  return useQuery({
    queryKey: qk.subjectsBrowsable(),
    queryFn: () => subjectService.getBrowsable().then((r) => r.data),
    staleTime: 10 * 60 * 1000,
  });
}

export function useSelfEnroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (subjectId: number) => subjectService.selfEnroll(subjectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.subjectsEnrolled() });
      qc.invalidateQueries({ queryKey: qk.subjectsBrowsable() });
    },
  });
}

export function useSelfUnenroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (subjectId: number) => subjectService.selfUnenroll(subjectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.subjectsEnrolled() });
      qc.invalidateQueries({ queryKey: qk.subjectsBrowsable() });
    },
  });
}

export function useEnrollByCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => subjectService.enrollByCode(code),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.subjectsEnrolled() });
    },
  });
}

export function useRegenerateEnrollCode(subjectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => subjectService.regenerateEnrollCode(subjectId),
    onSuccess: (data) => {
      qc.setQueryData<Subject[]>(qk.subjectsMy(), (prev) =>
        prev?.map((s) => (s.id === subjectId ? { ...s, enrollCode: data.enrollCode } : s))
      );
    },
  });
}
