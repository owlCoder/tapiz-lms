import { useMemo } from "react";
import { useFacultyCalendar } from "../../academic-calendar";
import { useAgendaRanges } from "../../agenda";
import { useMyExamTerms } from "../../exams";
import { useEnrolledSubjects } from "../../subjects";
import { isUnderCondition, subjectAttendance } from "../models/attendanceStanding";
import { isRecorded, registrationState, studentEvents } from "../models/events";
import { agendaRanges } from "../models/windows";
import { useStudentAttendance } from "./useStudentAttendance";
import { useSubjectPoints } from "./useSubjectPoints";

/** Everything the student's overview shows, from data the app already has. */
export function useStudentHome(now: Date, offset: number) {
  const enrolled = useEnrolledSubjects();
  const subjects = [...(enrolled.data ?? [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const ids = subjects.map((subject) => subject.id);

  const day = now.toDateString();
  const ranges = useMemo(() => agendaRanges(new Date(day), offset), [day, offset]);
  const agenda = useAgendaRanges(ranges);
  const exams = useMyExamTerms();
  const calendar = useFacultyCalendar();
  const attendance = useStudentAttendance(ids);
  const points = useSubjectPoints(ids);

  const events = studentEvents({
    items: agenda.flatMap((query) => query.data?.items ?? []),
    examTerms: exams.data ?? [],
    attendance,
    blackouts: calendar.data?.blackouts ?? [],
  }, now);

  const rows = subjects.map((subject, index) => {
    const { sessions, attendances } = attendance[index]!;
    return {
      subject,
      attendance: sessions && attendances ? subjectAttendance(subject, sessions, attendances) : null,
      points: points[index]!,
    };
  });

  // The session that takes attendance right now, when there is one.
  const live = attendance.flatMap((entry, index) => {
    const session = entry.sessions?.find((candidate) => candidate.isActive);
    return session ? [{ subject: subjects[index]!, session, recorded: entry.attendances ? isRecorded(session, entry.attendances) : false }] : [];
  });

  return {
    // The first range is today's; later ones load while the reader moves through the weeks.
    isLoading: enrolled.isLoading || Boolean(agenda[0]?.isLoading),
    failed: agenda.some((query) => query.isError) || exams.isError,
    events,
    rows,
    open: live.find((entry) => !entry.recorded) ?? live[0] ?? null,
    examsToRegister: (exams.data ?? []).filter((term) => registrationState(term, now) === "register"),
    underCondition: rows.filter((row) => row.attendance && isUnderCondition(row.attendance.standing)),
  };
}
