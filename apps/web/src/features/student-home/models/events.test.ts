import { describe, expect, it } from "vitest";
import type { AgendaItemDto } from "@tapizlabs/sdk/contracts";
import type { Subject } from "../../../shared/models/Subject";
import { subjectAttendance } from "./attendanceStanding";
import { nextEvent, openTasks, studentEvents, type ExamTermSource, type StudentSources } from "./events";
import { agendaRanges } from "./windows";

const now = new Date("2026-12-26T12:00:00");

const item = (patch: Partial<AgendaItemDto>) => ({
  id: "quiz:1", kind: "quiz", title: "Kviz", subjectId: 1, subjectName: "Baze", status: "open",
  startsAt: "2026-12-20T08:00:00", endsAt: "2026-12-28T23:00:00", location: null,
  target: { type: "quiz", entityId: 1, subjectId: 1 }, ...patch,
}) as AgendaItemDto;

const term: ExamTermSource = {
  id: 2, subjectId: 1, subjectName: "Baze", name: "Januar", examAt: "2027-01-22T09:00:00",
  registrationDeadline: "2027-01-15T23:59:00", maxSeats: null, registeredCount: 3, isRegistered: false,
};

const lecture = (id: number) => item({
  id: `lecture:${id}`, kind: "lecture", status: "completed", startsAt: "2026-12-24T10:00:00", endsAt: null,
  target: { type: "lecture", entityId: id, subjectId: 1 },
});

const sources = (patch: Partial<StudentSources>): StudentSources =>
  ({ items: [], examTerms: [], attendance: [], blackouts: [], ...patch });

describe("studentEvents", () => {
  it("dates work by when it closes, once, and offers only what is open", () => {
    const events = studentEvents(sources({
      items: [item({}), item({}), item({ id: "practical:3", kind: "practical", status: "submitted" }), item({ id: "form:4", kind: "form", endsAt: null })],
    }), now);
    expect(events.map((event) => [event.id, event.action, event.state])).toEqual([
      ["quiz:1", "start", null],
      ["practical:3", null, "submitted"],
    ]);
  });

  it("adds the day exam registration closes", () => {
    const events = studentEvents(sources({ examTerms: [term] }), now);
    expect(events).toMatchObject([{ kind: "registration", action: "register", title: "Januar" }]);
    expect(studentEvents(sources({ examTerms: [{ ...term, isRegistered: true }] }), now)).toEqual([]);
  });

  it("says whether the student was recorded, counting a term held for two groups once", () => {
    const sessions = [
      { id: 10, sessionNumber: 1, sessionType: "Predavanja", isActive: false },
      { id: 11, sessionNumber: 2, sessionType: "Predavanja", isActive: false },
      { id: 12, sessionNumber: 3, sessionType: "Predavanja", isActive: true },
    ];
    const attendances = [{ session: { sessionNumber: 1, sessionType: "Predavanja" } }];
    const events = studentEvents(sources({ items: [lecture(10), lecture(11), lecture(12)], attendance: [{ subjectId: 1, sessions, attendances }] }), now);
    expect(events.map((event) => [event.sessionNumber, event.action, event.state])).toEqual([
      [1, null, "present"], [2, null, "notRecorded"], [3, "scan", null],
    ]);
  });

  it("says nothing about presence while attendance is unknown", () => {
    const sessions = [{ id: 10, sessionNumber: 1, sessionType: "Predavanja", isActive: false }];
    const [event] = studentEvents(sources({ items: [lecture(10)], attendance: [{ subjectId: 1, sessions, attendances: undefined }] }), now);
    expect(event).toMatchObject({ action: null, state: null });
  });
});

describe("nextEvent and openTasks", () => {
  const events = studentEvents(sources({
    items: [item({ id: "done", status: "submitted", endsAt: "2026-12-27T00:00:00" }), item({ id: "todo" })],
  }), now);

  it("skip finished work", () => {
    expect(nextEvent(events, now)?.id).toBe("todo");
    expect(openTasks(events, now).map((event) => event.id)).toEqual(["todo"]);
  });
});

describe("subjectAttendance", () => {
  const subject = { absenceThreshold: 3, sessionTypeLimits: {}, minAttendancePct: 70 } as unknown as Subject;
  const sessions = [1, 2, 3].map((sessionNumber) => ({ sessionNumber, sessionType: "Predavanja" }));
  const attended = (...numbers: number[]) => numbers.map((sessionNumber) =>
    ({ id: sessionNumber, recordedAt: "", session: { id: sessionNumber, sessionNumber, sessionType: "Predavanja" } }));

  it("flags a subject under its exam condition", () => {
    expect(subjectAttendance(subject, sessions, attended(1))).toMatchObject({ attended: 1, total: 3, pct: 33, standing: "belowExam" });
    expect(subjectAttendance(subject, sessions, attended(1, 2, 3)).standing).toBe("meetsExam");
  });

  it("has no percentage before the first session", () => {
    expect(subjectAttendance(subject, [], [])).toMatchObject({ pct: null, standing: "noSessions" });
  });
});

describe("agendaRanges", () => {
  it("keeps the months ahead loaded and adds the ones the strip moves to", () => {
    expect(agendaRanges(now, 0)).toHaveLength(4);
    expect(agendaRanges(now, 20).length).toBeGreaterThan(4);
    for (const range of agendaRanges(now, -9)) {
      expect(Date.parse(range.end) - Date.parse(range.start)).toBeLessThanOrEqual(31 * 24 * 60 * 60 * 1000);
    }
  });
});
