import assert from "node:assert/strict";
import test from "node:test";
import { ReleaseCalendarService } from "../src/Application/services/releaseCalendar/ReleaseCalendarService";
import type { IReleaseCalendarRepository } from "../src/Domain/repositories/releaseCalendar/IReleaseCalendarRepository";
import { Ok } from "../src/shared/result";

const actor = { id: 9, role: "assistant", universityId: 2, facultyId: 3 };
const input = { contentType: "material" as const, contentId: 10, subjectId: 4, title: "Week one", releaseAt: new Date("2026-09-01T09:00:00Z") };

test("release calendar rejects ranges over one year before repository access", async () => {
  let queried = false;
  const repo = { list: async () => { queried = true; return Ok([]); } } as unknown as IReleaseCalendarRepository;
  const result = await new ReleaseCalendarService(repo).list(actor, { startsAt: new Date("2026-01-01"), endsAt: new Date("2027-01-03") });
  assert.equal(result.ok, false);
  assert.equal(queried, false);
});

test("release calendar requires content ownership before scheduling", async () => {
  let persisted = false;
  const repo = {
    canManageContent: async () => Ok(false),
    upsert: async () => { persisted = true; return Ok({ ...input, id: 1, createdByUserId: actor.id, updatedByUserId: actor.id, createdAt: new Date(), updatedAt: new Date() }); },
  } as unknown as IReleaseCalendarRepository;
  const result = await new ReleaseCalendarService(repo).schedule(actor, input);
  assert.equal(result.ok, false);
  assert.equal(persisted, false);
});

test("release calendar upserts an authorized schedule", async () => {
  const repo = {
    canManageContent: async () => Ok(true),
    upsert: async (_tenant: unknown, value: typeof input & { actorId: number }) => Ok({ ...value, id: 1, createdByUserId: value.actorId, updatedByUserId: value.actorId, createdAt: new Date(), updatedAt: new Date() }),
  } as unknown as IReleaseCalendarRepository;
  const result = await new ReleaseCalendarService(repo).schedule(actor, input);
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.value.releaseAt.toISOString(), input.releaseAt.toISOString());
});
