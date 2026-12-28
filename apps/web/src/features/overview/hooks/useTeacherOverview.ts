import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { examService } from "@stative/sdk/exams";
import { practicalService, quizService } from "@stative/sdk/knowledge";
import { calendarEntries, useFacultyCalendar } from "../../academic-calendar";
import { useMonthlyReport } from "../../analytics";
import { useGradingQueue } from "../../knowledge";
import { useAssistantSlots } from "../../officeHours";
import { useMySubjects } from "../../subjects";
import { useTodos } from "../../todos";
import { dayEvents } from "../models/calendar";
import { atRiskCount, latestSession, subjectRows } from "../models/overviewData";
import { latestYears } from "../../../shared/models/courses";

const STALE_MS = 5 * 60 * 1000;

/** Everything the teacher's overview shows, from data the app already has. */
export function useTeacherOverview() {
  const subjects = useMySubjects();
  const report = useMonthlyReport();
  const queue = useGradingQueue();
  const todos = useTodos();
  const slots = useAssistantSlots(false);
  const calendar = useFacultyCalendar();
  const ids = (subjects.data ?? []).map((subject) => subject.id);

  const exams = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["exams", "terms", id],
      queryFn: () => examService.listTerms(id).then((response) => response.data),
      staleTime: STALE_MS,
    })),
  });
  const practicals = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["overview", "practicals", id],
      queryFn: () => practicalService.list(id).then((response) => response.data),
      staleTime: STALE_MS,
    })),
  });
  const quizzes = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["overview", "quizzes", id],
      queryFn: () => quizService.list(id, 1, 50).then((response) => response.data.data),
      staleTime: STALE_MS,
    })),
  });

  const entries = calendarEntries(calendar.data ?? null);
  // Days off may be entered as breaks or as periods; the same one is listed once.
  const daysOff = [...new Map(entries.filter((entry) => entry.kind === "non_working").map((entry) => [`${entry.from}|${entry.to}|${entry.title}`, entry])).values()];

  const reports = useMemo(() => report.data?.reports ?? [], [report.data]);
  // Attendance is followed for the year being taught; earlier years stay out of the counts.
  const taught = latestYears(subjects.data ?? []);
  const taughtIds = new Set(taught.map((subject) => subject.id));
  const taughtReports = reports.filter((entry) => taughtIds.has(entry.subjectId));

  return {
    isLoading: subjects.isLoading || report.isLoading,
    rows: subjectRows(taught, reports),
    session: latestSession(reports),
    waiting: {
      grading: queue.data?.length ?? 0,
      todos: (todos.data ?? []).filter((todo) => !todo.is_done).length,
      atRisk: atRiskCount(taughtReports),
    },
    events: dayEvents({
      subjects: subjects.data ?? [],
      reports,
      slots: slots.data ?? [],
      exams: exams.flatMap((query) => query.data ?? []),
      practicals: practicals.flatMap((query, index) => (query.data ?? []).map((activity) => ({ ...activity, subjectId: ids[index] }))),
      quizzes: quizzes.flatMap((query) => query.data ?? []),
      blackouts: daysOff.map((entry) => ({ id: entry.id, name: entry.title, startsAt: `${entry.from}T00:00:00`, endsAt: `${entry.to}T00:00:00` })),
    }),
    calendar: { entries, categories: calendar.data?.categories ?? [] },
  };
}
