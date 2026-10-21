// Derives "QR no-show" student list from existing attendance + session + enrolled data.
// No new API endpoint required - all data is already fetched on the Attendances page.
import { useMemo } from "react";
import { useAttendancesFlat } from "./useAttendanceQueries";
import { useSessions } from "./useSessionQueries";
import { useSubjectStudents } from "../../../features/subjects";
import type { AbsenceStudent, AbsenceFilter } from "../../../shared/models/Absence";
import type { SessionType } from "../../../constants/SessionTypes";
import { ALL_SESSION_TYPES } from "../../../constants/SessionTypes";

export function useAbsences(subjectId: number | null, filter: AbsenceFilter = "zero") {
  const { data: attendances = [], isLoading: loadingAtt }     = useAttendancesFlat(subjectId);
  const { data: sessions    = [], isLoading: loadingSess }    = useSessions(subjectId);
  const { data: enrolledRaw = [], isLoading: loadingEnrolled } = useSubjectStudents(subjectId);

  const isLoading = loadingAtt || loadingSess || loadingEnrolled;

  const totalTerms = useMemo(() => new Set(sessions.map((s) => `${s.sessionType}#${s.sessionNumber}`)).size, [sessions]);

  const report = useMemo((): AbsenceStudent[] => {
    if (!subjectId || isLoading) return [];

    const enrolledStudents = enrolledRaw.map((ss) => ss.student);

    // A term is (type, number); its realizations by several assistants or days count once, and
    // attending any of them is attending the term.
    const termOf = new Map(sessions.map((s) => [s.id, `${s.sessionType}#${s.sessionNumber}`]));
    const termsByType: Record<string, Set<string>> = {};
    for (const s of sessions) (termsByType[s.sessionType] ??= new Set()).add(`${s.sessionType}#${s.sessionNumber}`);

    // studentId -> terms attended
    const attendedMap = new Map<number, Set<string>>();
    for (const a of attendances) {
      const term = termOf.get(a.session.id);
      if (!term) continue;
      if (!attendedMap.has(a.student.id)) attendedMap.set(a.student.id, new Set());
      attendedMap.get(a.student.id)!.add(term);
    }

    const rows: AbsenceStudent[] = enrolledStudents.map((student) => {
      const attended = attendedMap.get(student.id) ?? new Set<string>();
      const totalSessions = totalTerms;
      const attendedSessions = attended.size;

      const byType = {} as Record<SessionType, { total: number; attended: number }>;
      for (const type of ALL_SESSION_TYPES) {
        const typeTerms = [...(termsByType[type] ?? [])];
        byType[type] = {
          total: typeTerms.length,
          attended: typeTerms.filter((term) => attended.has(term)).length,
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
  }, [subjectId, attendances, sessions, enrolledRaw, filter, isLoading, totalTerms]);

  return { report, isLoading, totalEnrolled: enrolledRaw.length, totalSessions: totalTerms };
}

