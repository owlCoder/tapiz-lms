import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

import { applyLockedPlacements } from "../src/Application/services/timetable/solver/lockedPlacements";
import { buildCandidateSlots } from "../src/Application/services/timetable/solver/candidateGeneration";
import type { SolverActivity } from "../src/Application/services/timetable/solver/TimetableOptimizer";
import type { TimetableEntryDto } from "../src/Domain/dto/timetable/TimetableDto";

function makeActivity(occurrenceId: string, subjectId: number, sessionType: SolverActivity["sessionType"], groupLabel = ""): SolverActivity {
  return { occurrenceId, subjectId, sessionType, groupLabel, schoolHours: 2, instructorIds: [100] };
}

function makeEntry(over: Partial<TimetableEntryDto> = {}): TimetableEntryDto {
  return {
    id: 1,
    versionId: 7,
    subjectId: 1,
    roomId: 5,
    dayOfWeek: 2,
    startTime: "09:15:00",
    endTime: "11:00:00",
    sessionType: "lecture",
    groupLabel: "",
    parityWeek: "all",
    note: "",
    instructorIds: [100],
    isLocked: true,
    lockedByUserId: 3,
    lockedAt: new Date(),
    studentGroupId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...over,
  };
}

test("locked entry is mapped onto its matching activity", () => {
  const activities = [makeActivity("1-lecture-0", 1, "lecture")];
  const slots = buildCandidateSlots(false, [2]);

  const result = applyLockedPlacements(activities, slots, [makeEntry()]);

  assert.equal(result.orphanedOccurrenceIds.length, 0);
  const locked = result.activities[0].locked;
  assert.ok(locked, "activity must carry the locked placement — without it the solver is free to move it");
  assert.equal(locked.roomId, 5);
});

test("Postgres HH:MM:SS times match the HH:MM slot grid", () => {
  const activities = [makeActivity("1-lecture-0", 1, "lecture")];
  const slots = buildCandidateSlots(false, [2]);

  const result = applyLockedPlacements(activities, slots, [makeEntry({ startTime: "09:15:00", endTime: "11:00:00" })]);

  const slot = result.slots.find((s) => s.id === result.activities[0].locked?.slotId);
  assert.ok(slot);
  assert.equal(slot.startTime, "09:15");
  assert.equal(slot.endTime, "11:00");
});

test("off-grid locked placement gets a synthetic slot rather than being dropped", () => {
  const activities = [makeActivity("1-lecture-0", 1, "lecture")];
  const slots = buildCandidateSlots(false, [2]);
  const before = slots.length;

  // 07:50-10:20 is a real published start that the canonical grid does not contain.
  const result = applyLockedPlacements(activities, slots, [makeEntry({ startTime: "07:50:00", endTime: "10:20:00" })]);

  assert.equal(result.slots.length, before + 1, "a synthetic slot must be added for the off-grid time");
  const slot = result.slots.find((s) => s.id === result.activities[0].locked?.slotId);
  assert.ok(slot);
  assert.equal(slot.startTime, "07:50");
  assert.equal(slot.endTime, "10:20");
  assert.equal(slot.dayOfWeek, 2);
});

test("multi-group locked entry resolves to the right group index", () => {
  const activities = [
    makeActivity("1-exercise_computer-0", 1, "exercise_computer", "1"),
    makeActivity("1-exercise_computer-1", 1, "exercise_computer", "2"),
  ];
  const slots = buildCandidateSlots(false, [2]);

  const result = applyLockedPlacements(activities, slots, [
    makeEntry({ sessionType: "exercise_computer", groupLabel: "2", roomId: 9 }),
  ]);

  assert.equal(result.activities[0].locked, undefined, "group 1 must stay free");
  assert.equal(result.activities[1].locked?.roomId, 9, "group 2 is the locked one");
});

test("lock for a requirement that no longer exists is reported, not silently dropped", () => {
  const activities = [makeActivity("1-lecture-0", 1, "lecture")];
  const slots = buildCandidateSlots(false, [2]);

  const result = applyLockedPlacements(activities, slots, [makeEntry({ subjectId: 42 })]);

  assert.deepEqual(result.orphanedOccurrenceIds, ["42-lecture-0"]);
  assert.equal(result.activities[0].locked, undefined);
});

test("no locked entries leaves activities and slots untouched", () => {
  const activities = [makeActivity("1-lecture-0", 1, "lecture")];
  const slots = buildCandidateSlots(false, [2]);

  const result = applyLockedPlacements(activities, slots, []);

  assert.equal(result.activities, activities);
  assert.equal(result.slots, slots);
  assert.deepEqual(result.orphanedOccurrenceIds, []);
});

test("two locks for one occurrence keep the first and report the duplicate", () => {
  const activities = [makeActivity("1-lecture-0", 1, "lecture")];
  const slots = buildCandidateSlots(false, [2]);

  const result = applyLockedPlacements(activities, slots, [
    makeEntry({ id: 1, roomId: 5 }),
    makeEntry({ id: 2, roomId: 8 }),
  ]);

  assert.equal(result.activities[0].locked?.roomId, 5);
  assert.deepEqual(result.orphanedOccurrenceIds, ["1-lecture-0"]);
});
