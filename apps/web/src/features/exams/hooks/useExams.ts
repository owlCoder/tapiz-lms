import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { examService } from "@tapizlabs/sdk/exams";
import type { CreateExamTermPayload, SetEligibilityConditionsPayload, UpdateExamTermPayload } from "@tapizlabs/sdk/exams";

export const examKeys = {
  terms: (subjectId: number) => ["exams", "terms", subjectId] as const,
  registrations: (termId: number) => ["exams", "registrations", termId] as const,
  myTerms: () => ["exams", "my-terms"] as const,
  eligibility: (termId: number) => ["exams", "eligibility", termId] as const,
  seating: (termId: number) => ["exams", "seating", termId] as const,
};

export function useExamTerms(subjectId: number | null) {
  return useQuery({
    queryKey: examKeys.terms(subjectId!),
    queryFn: () => examService.listTerms(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

export function useExamRegistrations(termId: number | null) {
  return useQuery({
    queryKey: examKeys.registrations(termId!),
    queryFn: () => examService.listRegistrations(termId!).then((r) => r.data),
    enabled: termId !== null,
  });
}

export function useMyExamTerms() {
  return useQuery({
    queryKey: examKeys.myTerms(),
    queryFn: () => examService.myTerms().then((r) => r.data),
  });
}

export function useCreateExamTerm(subjectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateExamTermPayload) => examService.createTerm(subjectId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: examKeys.terms(subjectId) }),
  });
}

export function useUpdateExamTerm(subjectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ termId, payload }: { termId: number; payload: UpdateExamTermPayload }) =>
      examService.updateTerm(termId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: examKeys.terms(subjectId) }),
  });
}

export function useDeleteExamTerm(subjectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (termId: number) => examService.deleteTerm(termId),
    onSuccess: () => qc.invalidateQueries({ queryKey: examKeys.terms(subjectId) }),
  });
}

export function useRegisterExam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ termId, confirmConflict }: { termId: number; confirmConflict?: boolean }) =>
      examService.register(termId, confirmConflict),
    onSuccess: () => qc.invalidateQueries({ queryKey: examKeys.myTerms() }),
  });
}

export function useUnregisterExam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (termId: number) => examService.unregister(termId),
    onSuccess: () => qc.invalidateQueries({ queryKey: examKeys.myTerms() }),
  });
}

export function useAssignExamSlot(termId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ registrationId, assignedSlotAt }: { registrationId: number; assignedSlotAt: string | null }) =>
      examService.assignSlot(termId, registrationId, { assignedSlotAt }),
    onSuccess: () => qc.invalidateQueries({ queryKey: examKeys.registrations(termId) }),
  });
}

export function useEligibilityConditions(termId: number | null) {
  return useQuery({
    queryKey: examKeys.eligibility(termId!),
    queryFn: () => examService.listEligibility(termId!).then((r) => r.data),
    enabled: termId !== null,
  });
}

export function useSetEligibilityConditions(termId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: SetEligibilityConditionsPayload) => examService.setEligibility(termId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: examKeys.eligibility(termId) }),
  });
}

export function useSeatingChart(termId: number | null) {
  return useQuery({
    queryKey: examKeys.seating(termId!),
    queryFn: () => examService.getSeating(termId!).then((r) => r.data),
    enabled: termId !== null,
  });
}

export function useGenerateSeatingChart(termId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => examService.generateSeating(termId).then((r) => r.data),
    onSuccess: (data) => qc.setQueryData(examKeys.seating(termId), data),
  });
}
