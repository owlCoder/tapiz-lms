import { useQueries } from "@tanstack/react-query";
import { attendanceService, sessionService } from "@tapizlabs/sdk/attendance";
import { qk } from "../../../shared/queryKeys";

const POLL_MS = 60 * 1000;

/** Held sessions and the student's own records for every subject. */
export function useStudentAttendance(subjectIds: number[]) {
  const sessions = useQueries({
    queries: subjectIds.map((id) => ({
      queryKey: ["sessions", "student", id],
      queryFn: () => sessionService.getForStudent(id).then((response) => response.data),
      staleTime: 30 * 1000,
      refetchInterval: POLL_MS,
    })),
  });
  const mine = useQueries({
    queries: subjectIds.map((id) => ({
      queryKey: qk.attendanceMy(id),
      queryFn: () => attendanceService.getMy(id).then((response) => response.data),
      staleTime: 0,
      refetchInterval: POLL_MS,
    })),
  });

  return subjectIds.map((subjectId, index) => ({
    subjectId,
    sessions: sessions[index]?.data,
    attendances: mine[index]?.data?.attendances,
  }));
}
