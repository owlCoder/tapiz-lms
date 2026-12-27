import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { attendanceService } from "@tapizlabs/sdk/attendance";
import { qk } from "../../../../shared/queryKeys";
import { useSubjectStudents } from "../../../subjects";
import { useAttendancesFlat } from "../../hooks/useAttendanceQueries";
import { useSessions } from "../../hooks/useSessionQueries";
import { buildMatrix } from "./matrixModel";

const LIVE_POLL_MS = 10_000;
/** A term with a live code is still being recorded; older ones only change by hand. */
const isLive = (session: { isActive: boolean; qrExpiresAt: string }) => session.isActive && Date.parse(session.qrExpiresAt) > Date.now();

/** Students, terms and who was at which, with the scans of running sessions that are not saved yet. */
export function useAttendanceBoard(subjectId: number | null) {
  const sessions = useSessions(subjectId);
  const attendances = useAttendancesFlat(subjectId);
  const enrolled = useSubjectStudents(subjectId);
  const live = (sessions.data ?? []).filter(isLive);
  const rosters = useQueries({
    queries: live.map((session) => ({
      queryKey: qk.attendanceSessionRoster(session.id),
      queryFn: async () => {
        const startedAt = Date.now();
        return { rows: (await attendanceService.getSessionRoster(session.id)).data, startedAt };
      },
      staleTime: 0,
      refetchInterval: LIVE_POLL_MS,
    })),
  });

  const students = useMemo(() => (enrolled.data ?? []).map((entry) => entry.student), [enrolled.data]);
  const pending = new Map(live.map((session, index) => [session.id, (rosters[index]?.data?.rows ?? []).map((row) => row.student.id)]));
  const matrix = buildMatrix(sessions.data ?? [], attendances.data ?? [], students, pending);

  return {
    ...matrix,
    sessions: sessions.data ?? [],
    students,
    attendances: attendances.data ?? [],
    isLoading: sessions.isLoading || attendances.isLoading || enrolled.isLoading,
    failed: sessions.isError || attendances.isError || enrolled.isError,
  };
}
