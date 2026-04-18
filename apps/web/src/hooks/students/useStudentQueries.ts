// React Query hooks for student data and mutations.
import { useQuery, useMutation, useQueryClient, type UseQueryOptions } from "@tanstack/react-query";
import { studentService } from "../../services/studentService";
import type { Student } from "../../models/students/Student";
import { qk } from "../queryKeys";

export function useStudents(opts?: Partial<UseQueryOptions>) {
  return useQuery({
    queryKey: qk.students(),
    queryFn: () => studentService.getAll().then((r) => r.data),
    ...(opts as object),
  });
}

export function useStudentMe() {
  return useQuery({
    queryKey: qk.studentMe(),
    queryFn: () => studentService.getMe().then((r) => r.data),
  });
}

export function useUpdateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Student> }) =>
      studentService.update(id, data).then((r) => r.data),
    onSuccess: (updated) => {
      qc.setQueryData<Student[]>(qk.students(), (prev) =>
        prev?.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)),
      );
    },
  });
}

export function useResetStudentPassword() {
  return useMutation({
    mutationFn: (studentId: number) =>
      import("../../services/authService").then((m) =>
        m.authService.resetStudentPassword(studentId).then((r) => r.data),
      ),
  });
}
