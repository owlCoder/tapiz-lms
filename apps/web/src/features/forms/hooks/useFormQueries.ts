// React Query hooks for forms, responses, and sharing.
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { formService } from "@tapizlabs/sdk/forms";
import { qk } from "../../../shared/queryKeys";
import type { FormSharePermission } from "../models/Form";

export function useForms(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: qk.forms(),
    queryFn: () => formService.list().then((r) => r.data),
    staleTime: 5 * 60 * 1000,
    enabled: options.enabled ?? true,
  });
}

export function useFormShares(formId: number | null) {
  return useQuery({
    queryKey: qk.formShares(formId ?? 0),
    queryFn: () => formService.listShares(formId!).then((r) => r.data),
    enabled: formId != null,
    staleTime: 60 * 1000,
  });
}

export function useShareForm(formId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ assistantId, permission }: { assistantId: number; permission: FormSharePermission }) =>
      formService.share(formId, assistantId, permission).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.formShares(formId) });
      qc.invalidateQueries({ queryKey: qk.forms() });
    },
  });
}

export function useUnshareForm(formId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assistantId: number) => formService.unshare(formId, assistantId).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.formShares(formId) });
      qc.invalidateQueries({ queryKey: qk.forms() });
    },
  });
}

// ── Student-facing (subject-linked forms) ────────────────────────────────────

/** Open, subject-linked forms for a subject the student is enrolled in. */
export function useStudentForms(subjectId: number | null) {
  return useQuery({
    queryKey: qk.studentForms(subjectId ?? 0),
    queryFn: () => formService.listOpenForSubject(subjectId!).then((r) => r.data),
    enabled: subjectId != null,
    staleTime: 60 * 1000,
  });
}

/** The form a student fills (questions included). */
export function useStudentFormView(formId: number | null) {
  return useQuery({
    queryKey: qk.studentFormView(formId ?? 0),
    queryFn: () => formService.getStudentView(formId!).then((r) => r.data),
    enabled: formId != null,
    staleTime: 60 * 1000,
  });
}

/** The student's own previously-submitted response, or null. */
export function useMyFormResponse(formId: number | null) {
  return useQuery({
    queryKey: qk.studentFormMine(formId ?? 0),
    queryFn: () => formService.getMyResponse(formId!).then((r) => r.data),
    enabled: formId != null,
    staleTime: 60 * 1000,
  });
}

/** Submit an authenticated student response (tracked by student id). */
export function useSubmitStudentForm(formId: number, subjectId: number | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (answers: Record<string, string | string[]>) =>
      formService.submitAuth(formId, answers).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.studentFormMine(formId) });
      if (subjectId != null) qc.invalidateQueries({ queryKey: qk.studentForms(subjectId) });
    },
  });
}
