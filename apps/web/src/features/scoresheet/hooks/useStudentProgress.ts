import { useQuery } from "@tanstack/react-query";
import { studentProgressService } from "../services/studentProgressService";

export function useStudentProgress(subjectId: number | null, studentId: number | null) {
  return useQuery({
    queryKey: ["student-progress", subjectId, studentId],
    queryFn: () =>
      studentProgressService
        .get(subjectId!, studentId!)
        .then((r) => r.data),
    enabled: subjectId !== null && studentId !== null,
    staleTime: 60 * 1000,
  });
}
