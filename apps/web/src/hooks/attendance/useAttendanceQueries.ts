// React Query hooks for attendance records and statistics.
import { useQuery } from "@tanstack/react-query";
import { attendanceService } from "../../services/attendanceService";
import { qk } from "../queryKeys";

export function useAttendances(subjectId: number | null) {
  return useQuery({
    queryKey: qk.attendances(subjectId!),
    queryFn: () => attendanceService.getAll(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

export function useAttendanceStats(subjectId: number | null) {
  return useQuery({
    queryKey: qk.attendanceStats(subjectId!),
    queryFn: () => attendanceService.getStats(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

export function useAttendanceMatrix(subjectId: number | null) {
  return useQuery({
    queryKey: qk.attendanceMatrix(subjectId!),
    queryFn: () => attendanceService.getMatrix(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

export function useMyAttendance(subjectId: number | null) {
  return useQuery({
    queryKey: qk.attendanceMy(subjectId!),
    queryFn: () => attendanceService.getMy(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}
