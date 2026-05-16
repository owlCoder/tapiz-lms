// React Query hooks for assistant and student profile data.
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../../../services/apiClient";
import { authService } from "../../../services/authService";
import { qk } from "../../../shared/queryKeys";

export function useAssistantProfile() {
  return useQuery({
    queryKey: qk.assistantProfile(),
    queryFn: () => apiClient.get("/auth/assistant-profile").then((r) => r.data),
    staleTime: 2 * 60 * 1000,
  });
}

export function useStudentProfile() {
  return useQuery({
    queryKey: qk.studentProfile(),
    queryFn: () => apiClient.get("/auth/student-profile").then((r) => r.data),
    staleTime: 2 * 60 * 1000,
  });
}

export function useUpdateStudentProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { firstName?: string; lastName?: string; grupa?: number | null }) =>
      authService.updateStudentProfile(data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.studentProfile() }),
  });
}

export function useUpdateAssistantProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { firstName?: string; lastName?: string; email?: string }) =>
      authService.updateAssistantProfile(data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.assistantProfile() }),
  });
}
