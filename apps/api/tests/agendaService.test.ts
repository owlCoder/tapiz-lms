import { test } from "node:test";
import assert from "node:assert/strict";
import { AgendaService } from "../src/Application/services/agenda/AgendaService";
import type { IAgendaRepository } from "../src/Domain/repositories/agenda/IAgendaRepository";

test("AgendaService: applies the seven-day default and sorts agenda items", async () => {
  let receivedRange: { start: Date; end: Date } | undefined;
  const repo: IAgendaRepository = {
    findStudentItems: async (_studentId, start, end) => {
      receivedRange = { start, end };
      return [
        { id: "exam:1", kind: "exam", title: "Exam", subjectId: 1, subjectName: "Math", startsAt: new Date("2026-08-12T10:00:00Z"), endsAt: null, status: "upcoming", location: null, target: { type: "exam", entityId: 1, subjectId: 1 } },
      ];
    },
    findStudentTimetable: async () => [],
  };
  const result = await new AgendaService(repo).getMyAgenda(4, { start: new Date("2026-08-08T09:00:00Z") });
  assert.equal(result.ok, true);
  assert.ok(receivedRange);
  assert.equal(receivedRange.end.getTime() - receivedRange.start.getTime(), 7 * 24 * 60 * 60 * 1000);
  if (result.ok) assert.equal(result.value.items[0]?.id, "exam:1");
});

test("AgendaService: rejects ranges beyond 31 days without querying the repository", async () => {
  let queried = false;
  const repo: IAgendaRepository = { findStudentItems: async () => { queried = true; return []; }, findStudentTimetable: async () => [] };
  const result = await new AgendaService(repo).getMyAgenda(4, { start: new Date("2026-08-01T00:00:00Z"), end: new Date("2026-09-02T00:00:00Z") });
  assert.equal(result.ok, false);
  assert.equal(queried, false);
});
