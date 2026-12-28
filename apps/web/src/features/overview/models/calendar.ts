import type { DayEvent, DayEventKind } from "../../../shared/models/dayEvents";
import { startOfDay } from "../../../shared/models/days";

/** Forms and exam registration are dated things for students only. */
export type TeacherEventKind = Exclude<DayEventKind, "form" | "registration">;

export interface TeacherEvent extends DayEvent {
  kind: TeacherEventKind;
  /** Present students, bookings, registrations or handed-in work. */
  count: number | null;
  /** Students enrolled in the subject, where the count is out of all of them. */
  enrolled: number | null;
}

export interface CalendarSources {
  subjects: { id: number; name: string }[];
  reports: { subjectId: number; enrolledCount: number; sessionAttendance: { sessionNumber: number; count: number; createdAt: string }[] }[];
  slots: { id: number; subjectId: number | null; startsAt: string; endsAt: string; location: string; isActive: boolean; bookingCount: number }[];
  exams: { id: number; subjectId: number; name: string; examAt: string; location: string; registeredCount: number }[];
  practicals: { id: number; subjectId: number; title: string; uploadsCloseAt: string | null; submissionCount: number }[];
  quizzes: { id: number; subject_id: number; title: string; closesAt: string | null; status: string }[];
  blackouts: { id: number | string; name: string; startsAt: string; endsAt: string }[];
}

/** Every dated thing of the teacher's subjects, oldest first. */
export function dayEvents({ subjects, reports, slots, exams, practicals, quizzes, blackouts }: CalendarSources): TeacherEvent[] {
  const nameOf = (id: number | null) => subjects.find((subject) => subject.id === id)?.name ?? null;
  const enrolledIn = (id: number) => reports.find((report) => report.subjectId === id)?.enrolledCount ?? null;
  const event = (base: Pick<TeacherEvent, "id" | "kind" | "at"> & Partial<TeacherEvent>): TeacherEvent => ({
    endsAt: null, title: "", subjectName: null, location: null, sessionNumber: null, count: null, enrolled: null, ...base,
  });

  return [
    ...reports.flatMap((report) => report.sessionAttendance.map((session) => event({
      id: `session-${report.subjectId}-${session.sessionNumber}`, kind: "session", at: new Date(session.createdAt),
      subjectName: nameOf(report.subjectId), sessionNumber: session.sessionNumber, count: session.count, enrolled: report.enrolledCount,
    }))),
    ...slots.filter((slot) => slot.isActive).map((slot) => event({
      id: `slot-${slot.id}`, kind: "officeHours", at: new Date(slot.startsAt), endsAt: new Date(slot.endsAt),
      subjectName: nameOf(slot.subjectId), location: slot.location || null, count: slot.bookingCount,
    })),
    ...exams.map((exam) => event({
      id: `exam-${exam.id}`, kind: "exam", at: new Date(exam.examAt), title: exam.name,
      subjectName: nameOf(exam.subjectId), location: exam.location || null, count: exam.registeredCount,
    })),
    ...practicals.filter((activity) => activity.uploadsCloseAt).map((activity) => event({
      id: `practical-${activity.id}`, kind: "practical", at: new Date(activity.uploadsCloseAt!), title: activity.title,
      subjectName: nameOf(activity.subjectId), count: activity.submissionCount, enrolled: enrolledIn(activity.subjectId),
    })),
    ...quizzes.filter((quiz) => quiz.closesAt && quiz.status !== "draft").map((quiz) => event({
      id: `quiz-${quiz.id}`, kind: "quiz", at: new Date(quiz.closesAt!), title: quiz.title, subjectName: nameOf(quiz.subject_id),
    })),
    ...blackouts.map((blackout) => event({
      id: `holiday-${blackout.id}`, kind: "holiday", at: startOfDay(new Date(blackout.startsAt)), endsAt: new Date(blackout.endsAt), title: blackout.name,
    })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());
}
