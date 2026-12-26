import { useQueries, useQuery } from "@tanstack/react-query";
import { academicCalendarService } from "@tapizlabs/sdk/academic-calendar";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import { sessionService } from "@tapizlabs/sdk/attendance";
import { useAuth } from "../../auth";
import { useMyAllAttendance, useMyAttendance } from "../../attendance";
import { summarizeSheet } from "../../grades";
import { useStudentScoreSubjects } from "../../scoresheet";
import { currentSemester } from "../models/semester";
import { studentScoreQk } from "../../../shared/queryKeys";

/** The teaching period of the student's faculty, if the faculty has entered one. */
export function useCurrentSemester(now: Date) {
  const { user } = useAuth();
  const facultyId = user?.facultyId ?? null;
  const { data } = useQuery({
    queryKey: ["academic-calendar", "student", facultyId],
    queryFn: () =>
      academicCalendarService.list({ type: "faculty", id: facultyId! }).then((response) => response.data),
    enabled: facultyId !== null,
    staleTime: 60 * 60 * 1000,
  });
  return currentSemester(data?.periods ?? [], now);
}

/** A session that is open for attendance right now, in any of the given subjects. */
export function useOpenSession(subjects: { id: number; name: string }[]) {
  const results = useQueries({
    queries: subjects.map((subject) => ({
      queryKey: ["sessions", "student", subject.id],
      queryFn: () => sessionService.getForStudent(subject.id).then((response) => response.data),
      staleTime: 30 * 1000,
      refetchInterval: 60 * 1000,
    })),
  });
  const index = results.findIndex((result) => result.data?.some((session) => session.isActive));
  const subject = index >= 0 ? subjects[index] : null;
  const session = index >= 0 ? results[index]!.data!.find((entry) => entry.isActive)! : null;
  const { data: mine } = useMyAttendance(subject?.id ?? null);
  if (!subject || !session) return null;
  return {
    subject,
    session,
    recorded: mine?.attendances.some((attendance) => attendance.session?.id === session.id) ?? false,
  };
}

export interface SubjectProgress {
  /** Points from the newest score sheet of the subject; null when they cannot be summed honestly. */
  points: { earned: number; max: number } | null;
  hasSheet: boolean;
  attendance: { attended: number; total: number } | null;
}

/** Points and attendance for every enrolled subject. Sheets whose total is a formula show no sum here. */
export function useSubjectProgress(subjectIds: number[]): Map<number, SubjectProgress> {
  const { data: groups = [] } = useStudentScoreSubjects();
  const { data: attendance = [] } = useMyAllAttendance();
  const newest = subjectIds.map((id) => {
    const sheets = groups.find((group) => group.subject.id === id)?.sheets ?? [];
    return [...sheets].sort((a, b) => b.academicYear.localeCompare(a.academicYear) || b.id - a.id)[0] ?? null;
  });
  const views = useQueries({
    queries: newest.map((sheet) => ({
      queryKey: studentScoreQk.sheet(sheet?.id ?? 0),
      queryFn: () => scoreSheetService.studentSheet(sheet!.id).then((response) => response.data),
      enabled: sheet !== null,
      staleTime: 2 * 60 * 1000,
    })),
  });

  return new Map(
    subjectIds.map((id, index) => {
      const view = views[index]?.data;
      const summary = view?.row ? summarizeSheet(view.columns, view.row.computedCells) : null;
      const counted = attendance.find((entry) => entry.subjectId === id);
      return [
        id,
        {
          points: summary ? { earned: summary.earned, max: summary.max } : null,
          hasSheet: newest[index] !== null,
          attendance: counted
            ? { attended: counted.attendedCurrentYear, total: counted.totalSessionsCurrentYear }
            : null,
        },
      ];
    }),
  );
}
