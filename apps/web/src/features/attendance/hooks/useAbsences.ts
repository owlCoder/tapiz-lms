// Derives "QR no-show" student list from existing attendance + session + enrolled data.
// No new API endpoint required — all data is already fetched on the Attendances page.
import { useMemo } from "react";
import { useAttendancesFlat } from "../../../features/attendance/hooks/useAttendanceQueries";
import { useSessions } from "../../../features/attendance/hooks/useSessionQueries";
import { useSubjectStudents } from "../../../features/subjects/hooks/useSubjectQueries";
import type { AbsenceStudent, AbsenceFilter } from "../../../shared/models/Absence";
import type { SessionType } from "../../../constants/SessionTypes";
import { ALL_SESSION_TYPES } from "../../../constants/SessionTypes";

export function useAbsences(subjectId: number | null, filter: AbsenceFilter = "zero") {
  const { data: attendances = [], isLoading: loadingAtt }     = useAttendancesFlat(subjectId);
  const { data: sessions    = [], isLoading: loadingSess }    = useSessions(subjectId);
  const { data: enrolledRaw = [], isLoading: loadingEnrolled } = useSubjectStudents(subjectId);

  const isLoading = loadingAtt || loadingSess || loadingEnrolled;

  const report = useMemo((): AbsenceStudent[] => {
    if (!subjectId || isLoading) return [];

    const enrolledStudents = enrolledRaw.map((ss) => ss.student);

    // Count sessions per type
    const sessionsByType: Record<string, number[]> = {};
    for (const s of sessions) {
      if (!sessionsByType[s.sessionType]) sessionsByType[s.sessionType] = [];
      sessionsByType[s.sessionType].push(s.id);
    }

    // Build a map: studentId ? sessionId ? true (attended)
    const attendedMap = new Map<number, Set<number>>();
    for (const a of attendances) {
      if (!attendedMap.has(a.student.id)) attendedMap.set(a.student.id, new Set());
      attendedMap.get(a.student.id)!.add(a.session.id);
    }

    const rows: AbsenceStudent[] = enrolledStudents.map((student) => {
      const attended = attendedMap.get(student.id) ?? new Set<number>();
      const totalSessions = sessions.length;
      const attendedSessions = sessions.filter((s) => attended.has(s.id)).length;

      const byType = {} as Record<SessionType, { total: number; attended: number }>;
      for (const type of ALL_SESSION_TYPES) {
        const typeSessionIds = sessionsByType[type] ?? [];
        byType[type] = {
          total: typeSessionIds.length,
          attended: typeSessionIds.filter((id) => attended.has(id)).length,
        };
      }

      return { ...student, totalSessions, attendedSessions, byType };
    });

    // Apply filter
    return rows
      .filter((r) => {
        if (filter === "zero") return r.attendedSessions === 0;
        if (filter === "low")  return r.attendedSessions <= Math.floor(r.totalSessions * 0.25);
        return true; // "all"
      })
      .sort((a, b) =>
        a.attendedSessions - b.attendedSessions ||
        a.lastName.localeCompare(b.lastName, "sr")
      );
  }, [subjectId, attendances, sessions, enrolledRaw, filter, isLoading]);

  return { report, isLoading, totalEnrolled: enrolledRaw.length, totalSessions: sessions.length };
}
