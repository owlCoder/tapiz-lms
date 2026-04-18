// React Query hooks for assistant and student profile data.
import { useQuery } from "@tanstack/react-query";
import apiClient from "../../services/apiClient";
import { qk } from "../queryKeys";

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
