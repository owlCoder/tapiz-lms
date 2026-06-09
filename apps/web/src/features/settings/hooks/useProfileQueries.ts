// React Query hooks for assistant, student, and faculty manager profile data.
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "@tapizlabs/sdk/client/apiClient";
import { authService } from "@tapizlabs/sdk/resources/auth/authService";
import { qk } from "../../../shared/queryKeys";

export function useAssistantProfile(enabled = true) {
  return useQuery({
    queryKey: qk.assistantProfile(),
    queryFn: () => apiClient.get("/auth/assistant-profile").then((r) => r.data),
    staleTime: 2 * 60 * 1000,
    enabled,
  });
}

export function useStudentProfile(enabled = true) {
  return useQuery({
    queryKey: qk.studentProfile(),
    queryFn: () => apiClient.get("/auth/student-profile").then((r) => r.data),
    staleTime: 2 * 60 * 1000,
    enabled,
  });
}

export function useFacultyManagerProfile(enabled = true) {
  return useQuery({
    queryKey: ["fm", "profile"],
    queryFn: () => apiClient.get("/faculty-manager/me").then((r) => r.data),
    staleTime: 2 * 60 * 1000,
    enabled,
  });
}

export function useAdminProfile(enabled = true) {
  return useQuery({
    queryKey: ["admin", "profile"],
    queryFn: () => apiClient.get("/auth/admin-profile").then((r) => r.data),
    staleTime: 2 * 60 * 1000,
    enabled,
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
