import { describe, expect, it } from "vitest";
import { agendaDays, eventsOn } from "../../../shared/models/dayEvents";
import { dayEvents, type CalendarSources } from "./calendar";

const sources: CalendarSources = {
  subjects: [{ id: 1, name: "Baze" }],
  reports: [{ subjectId: 1, enrolledCount: 24, sessionAttendance: [{ sessionNumber: 3, count: 18, createdAt: "2026-12-26T12:15:00" }] }],
  slots: [{ id: 1, subjectId: 1, startsAt: "2026-12-28T10:00:00", endsAt: "2026-12-28T11:00:00", location: "", isActive: false, bookingCount: 0 }],
  exams: [{ id: 2, subjectId: 1, name: "Januar", examAt: "2027-01-22T09:00:00", location: "A1", registeredCount: 3 }],
  practicals: [{ id: 3, subjectId: 1, title: "Sprint", uploadsCloseAt: "2027-01-04T23:59:00", submissionCount: 11 }],
  quizzes: [
    { id: 4, subject_id: 1, title: "Kviz 6", closesAt: "2026-12-29T20:00:00", status: "published" },
    { id: 5, subject_id: 1, title: "Nacrt", closesAt: "2026-12-29T20:00:00", status: "draft" },
  ],
  blackouts: [{ id: 6, name: "Praznici", startsAt: "2026-12-31T00:00:00", endsAt: "2027-01-08T00:00:00" }],
};

const ids = (events: { id: string }[]) => events.map((event) => event.id);

describe("dayEvents", () => {
  it("lists dated things oldest first and leaves out drafts and inactive slots", () => {
    expect(ids(dayEvents(sources))).toEqual(["session-1-3", "quiz-4", "holiday-6", "practical-3", "exam-2"]);
  });

  it("carries the counts a row shows", () => {
    const [session] = dayEvents(sources);
    expect(session).toMatchObject({ subjectName: "Baze", sessionNumber: 3, count: 18, enrolled: 24 });
  });
});

describe("eventsOn", () => {
  it("keeps a break on every day it covers", () => {
    expect(ids(eventsOn(dayEvents(sources), new Date(2027, 0, 4)))).toEqual(["holiday-6", "practical-3"]);
  });
});

describe("agendaDays", () => {
  const today = new Date(2026, 11, 27);

  it("starts with the chosen day even when it is empty", () => {
    const [first, second] = agendaDays(dayEvents(sources), today, "all");
    expect(first.events).toEqual([]);
    expect(ids(second.events)).toEqual(["quiz-4"]);
  });

  it("lists a break once and filters by kind", () => {
    const days = agendaDays(dayEvents(sources), today, "teaching");
    expect(days.flatMap((day) => ids(day.events))).toEqual(["holiday-6"]);
  });
});
