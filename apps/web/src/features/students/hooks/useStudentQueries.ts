// React Query hooks for student data and mutations.
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { studentService } from "@tapizlabs/sdk/students";
import type { Student } from "../../../shared/models/Student";
import { qk } from "../../../shared/queryKeys";

export function useStudents(page = 1, limit = 10, search?: string, smer?: string, enrollmentYear?: number, sortField?: string, sortDir?: "asc" | "desc") {
  return useQuery({
    queryKey: [...qk.students(), page, limit, search ?? "", smer ?? "", enrollmentYear ?? 0, sortField ?? "", sortDir ?? "asc"],
    queryFn: () => studentService.getAll(page, limit, search, smer, enrollmentYear, sortField, sortDir).then((r) => r.data),
    placeholderData: keepPreviousData,
  });
}

export function useStudentFilterOptions() {
  return useQuery({
    queryKey: qk.studentFilterOptions(),
    queryFn: () => studentService.getFilterOptions().then((r) => r.data),
    staleTime: 10 * 60 * 1000,
  });
}

export function useStudentMe() {
  return useQuery({
    queryKey: qk.studentMe(),
    queryFn: () => studentService.getMe().then((r) => r.data),
    staleTime: 10 * 60 * 1000,
  });
}

export function useUpdateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Student> }) =>
      studentService.update(id, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.students() });
    },
  });
}

export function useCreateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      smer: string;
      indexNumber: number;
      enrollmentYear: number;
      lastName: string;
      firstName: string;
      email: string;
      password: string;
    }) => studentService.create(data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.students() });
    },
  });
}

export function useResetStudentPassword() {
  return useMutation({
    mutationFn: (studentId: number) =>
      import("@tapizlabs/sdk/auth").then((m) =>
        m.authService.resetStudentPassword(studentId).then((r) => r.data),
      ),
  });
}

export function usePendingStudents() {
  return useQuery({
    queryKey: qk.studentsPending(),
    queryFn: () => studentService.getPending().then((r) => r.data),
  });
}

export function useApproveStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (studentId: number) => studentService.approve(studentId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.studentsPending() });
      qc.invalidateQueries({ queryKey: qk.students() });
    },
  });
}

export function useApproveStudents() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (studentIds: number[]) => studentService.approveMany(studentIds).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.studentsPending() });
      qc.invalidateQueries({ queryKey: qk.students() });
      // The faculty-manager pages cache the same lists under their own keys.
      qc.invalidateQueries({ queryKey: ["fm", "students"] });
    },
  });
}

export function useDeleteStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (studentId: number) => studentService.remove(studentId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.studentsPending() });
      qc.invalidateQueries({ queryKey: qk.students() });
    },
  });
}
