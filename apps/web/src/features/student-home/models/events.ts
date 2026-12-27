import type { AgendaItemDto } from "@tapizlabs/sdk/contracts";
import type { DayEvent, DayEventKind } from "../../../shared/models/dayEvents";
import { startOfDay } from "../../../shared/models/days";
import { agendaTargetPath } from "../../agenda";

/** What the student can still do about an event. */
export type EventAction = "start" | "handIn" | "fillIn" | "register" | "scan";
/** How an event stands when there is nothing to do. */
export type EventState =
  | "submitted" | "filled" | "registered" | "present" | "notRecorded" | "booked"
  | "notYetOpen" | "closed" | "full" | "registrationClosed";

export interface StudentEvent extends DayEvent {
  action: EventAction | null;
  state: EventState | null;
  /** The page of this event. */
  to: string | null;
  /** Lectures, exercises and so on; only for held sessions. */
  sessionType: string | null;
}

export interface ExamTermSource {
  id: number;
  subjectId: number;
  subjectName: string;
  name: string;
  examAt: string;
  registrationDeadline: string | null;
  maxSeats: number | null;
  registeredCount: number;
  isRegistered: boolean;
}

export interface SubjectAttendanceSource {
  subjectId: number;
  /** Undefined while loading or when the request failed: then nothing is said about presence. */
  sessions: { id: number; sessionNumber: number; sessionType: string; isActive: boolean }[] | undefined;
  attendances: { session: { sessionNumber: number; sessionType: string } }[] | undefined;
}

export interface StudentSources {
  items: AgendaItemDto[];
  examTerms: ExamTermSource[];
  attendance: SubjectAttendanceSource[];
  blackouts: { id: number; name: string; startsAt: string; endsAt: string }[];
}

const KIND: Record<AgendaItemDto["kind"], DayEventKind> = {
  lecture: "session", office_hours: "officeHours", exam: "exam", practical: "practical", quiz: "quiz", form: "form",
};

const OPEN_ACTION = { quiz: "start", practical: "handIn", form: "fillIn" } as const;

export function registrationState(term: ExamTermSource, now: Date): "registered" | "register" | "full" | "registrationClosed" {
  if (term.isRegistered) return "registered";
  if (new Date(term.registrationDeadline ?? term.examAt) <= now) return "registrationClosed";
  return term.maxSeats !== null && term.registeredCount >= term.maxSeats ? "full" : "register";
}

/** Whether the student was recorded in a session; a term held for several groups counts once. */
export function isRecorded(
  session: { sessionNumber: number; sessionType: string },
  attendances: NonNullable<SubjectAttendanceSource["attendances"]>,
) {
  return attendances.some((entry) =>
    entry.session.sessionNumber === session.sessionNumber && entry.session.sessionType === session.sessionType);
}

const blank = {
  endsAt: null, title: "", subjectName: null, location: null, sessionNumber: null,
  action: null, state: null, to: null, sessionType: null,
} as const;

function fromItem(item: AgendaItemDto, { attendance, examTerms }: StudentSources, now: Date): StudentEvent | null {
  const base: StudentEvent = {
    ...blank,
    id: item.id,
    kind: KIND[item.kind],
    at: new Date(item.startsAt),
    subjectName: item.subjectName,
    location: item.location,
    to: agendaTargetPath(item),
  };

  if (item.kind === "lecture") {
    const subject = attendance.find((entry) => entry.subjectId === item.subjectId);
    const session = subject?.sessions?.find((entry) => entry.id === item.target.entityId);
    if (!session) return null;
    const recorded = subject?.attendances ? isRecorded(session, subject.attendances) : null;
    return {
      ...base,
      sessionNumber: session.sessionNumber,
      sessionType: session.sessionType,
      to: `/dashboard?subjectId=${item.subjectId}&tab=attendance`,
      action: recorded === false && session.isActive ? "scan" : null,
      state: recorded === null ? null : recorded ? "present" : session.isActive ? null : "notRecorded",
    };
  }
  if (item.kind === "office_hours") return { ...base, endsAt: item.endsAt ? new Date(item.endsAt) : null, state: "booked" };
  if (item.kind === "exam") {
    const term = examTerms.find((entry) => entry.id === item.target.entityId);
    const registration = item.status === "registered" ? "registered" : term ? registrationState(term, now) : null;
    return {
      ...base,
      title: item.title,
      action: registration === "register" ? "register" : null,
      state: registration === "register" ? null : registration,
    };
  }

  // Work with a closing time is listed on the day it closes; without one there is no date to show.
  if (!item.endsAt) return null;
  const at = new Date(item.endsAt);
  const state = item.status === "submitted" ? "submitted"
    : item.status === "responded" ? "filled"
      : item.status === "closed" || at < now ? "closed"
        : item.status === "upcoming" ? "notYetOpen" : null;
  return { ...base, at, title: item.title, state, action: state ? null : OPEN_ACTION[item.kind] };
}

/** Every dated thing of the student's subjects, oldest first. */
export function studentEvents(sources: StudentSources, now: Date): StudentEvent[] {
  // A task that opens in one loaded range and closes in another arrives twice.
  const items = [...new Map(sources.items.map((item) => [item.id, item])).values()];
  return [
    ...items.flatMap((item) => fromItem(item, sources, now) ?? []),
    ...sources.examTerms
      .filter((term) => term.registrationDeadline && ["register", "full"].includes(registrationState(term, now)))
      .map((term): StudentEvent => {
        const full = registrationState(term, now) === "full";
        return {
          ...blank,
          id: `registration:${term.id}`,
          kind: "registration",
          at: new Date(term.registrationDeadline!),
          title: term.name,
          subjectName: term.subjectName,
          action: full ? null : "register",
          state: full ? "full" : null,
          to: `/dashboard?subjectId=${term.subjectId}&tab=exams&examId=${term.id}`,
        };
      }),
    ...sources.blackouts.map((blackout): StudentEvent => ({
      ...blank,
      id: `holiday-${blackout.id}`,
      kind: "holiday",
      at: startOfDay(new Date(blackout.startsAt)),
      endsAt: new Date(blackout.endsAt),
      title: blackout.name,
    })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());
}

const DONE: EventState[] = ["submitted", "filled", "closed", "full", "registrationClosed"];

/** The next thing ahead that the student still has to do or to attend. */
export function nextEvent(events: StudentEvent[], now: Date): StudentEvent | null {
  return events.find((event) =>
    event.at >= now && event.kind !== "session" && event.kind !== "holiday" && !(event.state && DONE.includes(event.state))) ?? null;
}

/** Quizzes, activities and forms still to be handed in, soonest first. */
export function openTasks(events: StudentEvent[], now: Date) {
  return events.filter((event) =>
    ["quiz", "practical", "form"].includes(event.kind) && event.at >= now && (event.action !== null || event.state === "notYetOpen"));
}
