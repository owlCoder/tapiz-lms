import { useMemo } from "react";
import { calendarEntries, useFacultyCalendar } from "../../academic-calendar";
import { useAgendaRanges } from "../../agenda";
import { useMyExamTerms } from "../../exams";
import { useEnrolledSubjects } from "../../subjects";
import { studentEvents } from "../models/events";
import { monthRanges } from "../models/monthRanges";
import { useStudentAttendance } from "./useStudentAttendance";

/** Everything dated in the shown month and the next: own events and the faculty's periods. */
export function useStudentSchedule(month: Date, now: Date) {
  const enrolled = useEnrolledSubjects();
  const ids = (enrolled.data ?? []).map((subject) => subject.id);
  const key = month.getTime();
  const ranges = useMemo(() => monthRanges(new Date(key)), [key]);
  const agenda = useAgendaRanges(ranges);
  const exams = useMyExamTerms();
  const calendar = useFacultyCalendar();
  const attendance = useStudentAttendance(ids);

  const events = studentEvents({
    items: agenda.flatMap((query) => query.data?.items ?? []),
    examTerms: exams.data ?? [],
    attendance,
    // Days off come from the academic calendar below, which also has the other periods.
    blackouts: [],
  }, now);

  return {
    isLoading: enrolled.isLoading || agenda.some((query) => query.isLoading),
    failed: agenda.some((query) => query.isError) || exams.isError,
    events,
    entries: calendarEntries(calendar.data ?? null).filter((entry) => entry.kind !== "semester"),
    categories: calendar.data?.categories ?? [],
  };
}
