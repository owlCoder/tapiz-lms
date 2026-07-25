import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

import { buildCandidateSlots, generateCandidates, schoolHoursToMinutes } from "../src/Application/services/timetable/solver/candidateGeneration";
import { HighsTimetableOptimizer } from "../src/Application/services/timetable/solver/HighsTimetableOptimizer";
import { runStaticDiagnostics } from "../src/Application/services/timetable/solver/diagnostics";
import { validateSolverResult } from "../src/Application/services/timetable/solver/validateResult";
import { DEFAULT_OBJECTIVE_WEIGHTS, type SolverActivity, type SolverSlot } from "../src/Application/services/timetable/solver/TimetableOptimizer";
import { expandWorkloadToRequirements } from "../src/Application/services/timetable/solver/workloadExpansion";
import type { RoomDto } from "../src/Domain/dto/resourceBooking/ResourceBookingDto";
import { Ok } from "../src/shared/Result";

function makeRoom(id: number, roomType: RoomDto["roomType"], capacity: number | null = 40): RoomDto {
  return { id, facultyId: 1, name: `Room ${id}`, roomType, capacity, description: "", isActive: true, createdAt: new Date() };
}

/**
 * Activity factory that fills in the fond-driven `schoolHours` (2 = a 105-minute block, the most
 * common one in the official schedules) so each test only states the fields it actually exercises.
 */
function makeActivity(activity: Omit<SolverActivity, "schoolHours"> & { schoolHours?: number }): SolverActivity {
  return { schoolHours: 2, ...activity };
}

/** Slots for the default 2-school-hour block length used across these fixtures. */
function defaultSlots(includeSaturday = false): SolverSlot[] {
  return buildCandidateSlots(includeSaturday, [2]);
}

test("small-feasible: two lecture activities on one shared instructor place into different slots", async () => {
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "lecture_hall")];
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "A", subjectId: 1, sessionType: "lecture", groupLabel: "", instructorIds: [100] }),
    makeActivity({ occurrenceId: "B", subjectId: 2, sessionType: "lecture", groupLabel: "", instructorIds: [100] }),
  ];

  const { candidates, unplaceable } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  assert.equal(unplaceable.length, 0);

  const optimizer = new HighsTimetableOptimizer();
  const result = await optimizer.solve({ slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS }, { timeLimitMs: 5000 });

  assert.equal(result.status, "optimal");
  if (result.status !== "optimal") return;
  assert.equal(result.assignments.length, 2);
  const [a, b] = result.assignments;
  assert.notEqual(a.slotId, b.slotId, "shared instructor must not be double-booked into the same slot");

  const failures = validateSolverResult(activities, candidates, result.assignments, new Map());
  assert.deepEqual(failures, []);
});

test("small-feasible: locked entry keeps its fixed slot/room across a solve", async () => {
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "classroom")];
  const lockedSlotId = slots[0].id;
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "locked-A", subjectId: 1, sessionType: "exercise_auditory", groupLabel: "", instructorIds: [1], locked: { roomId: 1, slotId: lockedSlotId } }),
    makeActivity({ occurrenceId: "B", subjectId: 2, sessionType: "exercise_auditory", groupLabel: "", instructorIds: [2] }),
  ];

  const { candidates } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  const optimizer = new HighsTimetableOptimizer();
  const result = await optimizer.solve({ slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS }, { timeLimitMs: 5000 });

  assert.equal(result.status, "optimal");
  if (result.status !== "optimal") return;
  const lockedAssignment = result.assignments.find((a) => a.occurrenceId === "locked-A");
  assert.ok(lockedAssignment);
  assert.equal(lockedAssignment!.slotId, lockedSlotId);
  assert.equal(lockedAssignment!.roomId, 1);
});

test("small-infeasible: activity with no capacity-compatible room is caught by static diagnostics before the solver runs", () => {
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "classroom", 10)];
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "too-big", subjectId: 1, sessionType: "exercise_auditory", groupLabel: "", instructorIds: [1], requiredCapacity: 500 }),
  ];

  const { candidates, unplaceable } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  assert.equal(candidates.length, 0);
  assert.deepEqual(unplaceable, ["too-big"]);

  const diagnostics = runStaticDiagnostics(activities, unplaceable);
  assert.equal(diagnostics.length, 1);
  assert.equal(diagnostics[0].code, "NO_CANDIDATE_SLOT");
  assert.deepEqual(diagnostics[0].entityIds, ["too-big"]);
});

test("small-infeasible: two locked entries in the same room/slot are flagged before solving", () => {
  const slots = defaultSlots();
  const sharedSlotId = slots[0].id;
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "lockA", subjectId: 1, sessionType: "lecture", groupLabel: "", instructorIds: [], locked: { roomId: 1, slotId: sharedSlotId } }),
    makeActivity({ occurrenceId: "lockB", subjectId: 2, sessionType: "lecture", groupLabel: "", instructorIds: [], locked: { roomId: 1, slotId: sharedSlotId } }),
  ];

  const diagnostics = runStaticDiagnostics(activities, []);
  assert.equal(diagnostics.length, 1);
  assert.equal(diagnostics[0].code, "LOCKED_ENTRY_CONFLICT");
});

test("teacher availability window prunes candidates in the unavailable slot", () => {
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "classroom")];
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "A", subjectId: 1, sessionType: "other", groupLabel: "", instructorIds: [1] }),
  ];
  // Block the instructor for the entire candidate window (Mon-Fri, 08:00-20:30).
  const { candidates, unplaceable } = generateCandidates({
    slots, activities, rooms,
    teacherAvailability: [{ id: 1, assistantId: 1, dayOfWeek: 1, startTime: "00:00", endTime: "23:59", kind: "unavailable", createdAt: new Date() }],
    roomAvailability: [],
    weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  // Only Monday slots should be pruned — other days remain candidates.
  assert.ok(candidates.every((c) => !c.slotId.startsWith("d1-")));
  assert.equal(unplaceable.length, 0);
});

test("group hierarchy: parent and child group are never scheduled in the same slot", async () => {
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "lecture_hall"), makeRoom(2, "lecture_hall")];
  // Group 10 is the parent of group 11 — scheduling both at once must be avoided by the solver
  // since a session for the parent implicitly occupies every descendant group's time too.
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "parent-lecture", subjectId: 1, sessionType: "lecture", groupLabel: "", instructorIds: [], studentGroupId: 10, groupHierarchyIds: [10, 11] }),
    makeActivity({ occurrenceId: "child-exercise", subjectId: 2, sessionType: "lecture", groupLabel: "", instructorIds: [], studentGroupId: 11, groupHierarchyIds: [10, 11] }),
  ];

  const { candidates } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  const optimizer = new HighsTimetableOptimizer();
  const result = await optimizer.solve({ slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS }, { timeLimitMs: 5000 });

  assert.equal(result.status, "optimal");
  if (result.status !== "optimal") return;
  const [a, b] = result.assignments;
  assert.notEqual(a.slotId, b.slotId, "parent and child group must not share a slot");

  const groupHierarchy = new Map([[10, [10, 11]], [11, [10, 11]]]);
  const failures = validateSolverResult(activities, candidates, result.assignments, groupHierarchy);
  assert.deepEqual(failures, []);
});

test("medium-realistic: 8 activities across 3 shared instructors and 2 rooms solve without conflicts", async () => {
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "lecture_hall"), makeRoom(2, "classroom")];
  const activities: SolverActivity[] = Array.from({ length: 8 }, (_, i) => makeActivity({
    occurrenceId: `act-${i}`,
    subjectId: i,
    sessionType: i % 2 === 0 ? "lecture" as const : "exercise_auditory" as const,
    groupLabel: "",
    instructorIds: [i % 3],
  }));

  const { candidates, unplaceable } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  assert.equal(unplaceable.length, 0);

  const optimizer = new HighsTimetableOptimizer();
  const result = await optimizer.solve({ slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS }, { timeLimitMs: 5000 });

  assert.ok(result.status === "optimal" || result.status === "timelimit");
  if (result.status !== "optimal" && result.status !== "timelimit") return;
  assert.equal(result.assignments.length, 8);

  const failures = validateSolverResult(activities, candidates, result.assignments, new Map());
  assert.deepEqual(failures, []);
});

test("validateSolverResult flags a deliberately-corrupted assignment (double room booking)", () => {
  const slots = defaultSlots();
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "A", subjectId: 1, sessionType: "lecture", groupLabel: "", instructorIds: [] }),
    makeActivity({ occurrenceId: "B", subjectId: 2, sessionType: "lecture", groupLabel: "", instructorIds: [] }),
  ];
  const candidates = [
    { id: "A::c1", occurrenceId: "A", roomId: 1, slotId: slots[0].id, penalty: 0 },
    { id: "B::c1", occurrenceId: "B", roomId: 1, slotId: slots[0].id, penalty: 0 },
  ];
  const fakeBrokenAssignments = [
    { occurrenceId: "A", candidateId: "A::c1", roomId: 1, slotId: slots[0].id },
    { occurrenceId: "B", candidateId: "B::c1", roomId: 1, slotId: slots[0].id },
  ];
  const failures = validateSolverResult(activities, candidates, fakeBrokenAssignments, new Map());
  assert.ok(failures.some((f) => f.code === "ROOM_CONFLICT"));
});

test("max 8h/day per group (Pravilnik Član 4.3): 6 same-group activities cannot all land on one day", async () => {
  // Six 3-school-hour blocks (3x45 + 2x15 = 165min = 2.75h each) for one group total 16.5h —
  // more than double the 8h/day cap, so the solver must spread them across at least two days even
  // though each activity independently fits any same-day slot (distinct instructors/rooms, and
  // enough canonical start times per day that nothing else forces a spread).
  const slots = buildCandidateSlots(false, [3]);
  const rooms = Array.from({ length: 6 }, (_, i) => makeRoom(i + 1, "classroom"));
  const activities: SolverActivity[] = Array.from({ length: 6 }, (_, i) => makeActivity({
    occurrenceId: `act-${i}`,
    subjectId: i,
    sessionType: "other" as const,
    schoolHours: 3,
    groupLabel: "",
    instructorIds: [i],
    studentGroupId: 1,
    groupHierarchyIds: [1],
  }));

  const { candidates } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  const optimizer = new HighsTimetableOptimizer();
  const result = await optimizer.solve({ slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS }, { timeLimitMs: 5000 });

  assert.ok(result.status === "optimal" || result.status === "timelimit");
  if (result.status !== "optimal" && result.status !== "timelimit") return;
  assert.equal(result.assignments.length, 6);

  const slotById = new Map(slots.map((s: SolverSlot) => [s.id, s]));
  const hoursByDay = new Map<number, number>();
  for (const a of result.assignments) {
    const slot = slotById.get(a.slotId)!;
    hoursByDay.set(slot.dayOfWeek, (hoursByDay.get(slot.dayOfWeek) ?? 0) + 1.5);
  }
  for (const [, hours] of hoursByDay) {
    assert.ok(hours <= 8, `expected no day to exceed 8h, got ${hours}h`);
  }
});

test("expandWorkloadToRequirements: 2+2+0 fond with 70 students yields 1 lecture + 3 auditory-exercise groups", () => {
  const requirements = expandWorkloadToRequirements({
    subjectId: 42,
    weeklyHours: { lecture: 2, exercise_auditory: 2 },
    studentCount: 70,
    instructorIds: [1, 2],
  });

  const lecture = requirements.find((r) => r.sessionType === "lecture");
  assert.ok(lecture);
  assert.equal(lecture!.groupCount, 1, "lectures always collapse to a single SVI group");

  const exercise = requirements.find((r) => r.sessionType === "exercise_auditory");
  assert.ok(exercise);
  // 70 students / 32 max per auditory group (Član 4.11) => ceil(70/32) = 3 groups
  assert.equal(exercise!.groupCount, 3);
});

test("expandWorkloadToRequirements: computer/lab exercises use the stricter 16-student cap", () => {
  const requirements = expandWorkloadToRequirements({
    subjectId: 7,
    weeklyHours: { exercise_computer: 2 },
    studentCount: 33,
    instructorIds: [],
  });
  const exercise = requirements.find((r) => r.sessionType === "exercise_computer");
  assert.ok(exercise);
  // 33 / 16 (Član 4.12) => ceil = 3
  assert.equal(exercise!.groupCount, 3);
});

test("expandWorkloadToRequirements: zero-hour session types in weeklyHours are skipped", () => {
  const requirements = expandWorkloadToRequirements({
    subjectId: 1,
    weeklyHours: { lecture: 2, exercise_computer: 0 },
    studentCount: 20,
    instructorIds: [],
  });
  assert.equal(requirements.length, 1);
  assert.equal(requirements[0].sessionType, "lecture");
});

test("schoolHoursToMinutes reproduces the block lengths published in FTN's official schedules", () => {
  // 1h = 07:00-07:45, 2h = 13:15-15:00, 3h = 08:15-11:00, 4h = 15:15-19:00 (Pravilnik Član 4.4:
  // 15-minute breaks between the school hours of one block).
  assert.equal(schoolHoursToMinutes(1), 45);
  assert.equal(schoolHoursToMinutes(2), 105);
  assert.equal(schoolHoursToMinutes(3), 165);
  assert.equal(schoolHoursToMinutes(4), 225);
});

test("a subject's fond drives the generated block length, not a fixed 90-minute slot", () => {
  // Regression guard: 2+3+0 must yield a 105-minute lecture block and a 165-minute exercise block.
  const requirements = expandWorkloadToRequirements({
    subjectId: 1,
    weeklyHours: { lecture: 2, exercise_computer: 3 },
    studentCount: 16,
    instructorIds: [1],
  });
  const lecture = requirements.find((r) => r.sessionType === "lecture");
  const exercise = requirements.find((r) => r.sessionType === "exercise_computer");
  assert.equal(lecture?.schoolHours, 2);
  assert.equal(exercise?.schoolHours, 3);

  const slots = buildCandidateSlots(false, [2, 3]);
  const rooms = [makeRoom(1, "lecture_hall"), makeRoom(2, "lab")];
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "lec", subjectId: 1, sessionType: "lecture", schoolHours: 2, groupLabel: "", instructorIds: [1] }),
    makeActivity({ occurrenceId: "ex", subjectId: 1, sessionType: "exercise_computer", schoolHours: 3, groupLabel: "", instructorIds: [2] }),
  ];
  const { candidates, unplaceable } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  assert.equal(unplaceable.length, 0);

  const slotById = new Map(slots.map((s) => [s.id, s]));
  const minutes = (slotId: string) => {
    const slot = slotById.get(slotId)!;
    const [sh, sm] = slot.startTime.split(":").map(Number);
    const [eh, em] = slot.endTime.split(":").map(Number);
    return eh * 60 + em - (sh * 60 + sm);
  };
  // Every candidate offered to an occurrence must match that occurrence's own block length.
  for (const candidate of candidates) {
    const expected = candidate.occurrenceId === "lec" ? 105 : 165;
    assert.equal(minutes(candidate.slotId), expected, `${candidate.occurrenceId} got a ${minutes(candidate.slotId)}min slot`);
  }
});

test("sibling exercise groups may run in parallel (they do not share students)", async () => {
  // Regression guard: group-exclusivity once keyed on the whole hierarchy, so groups 101 and 102 —
  // siblings under parent 1 — were treated as conflicting. That forced every group's exercises into
  // distinct times and made an ordinary 4-subject/9-group semester infeasible.
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "lab", 32), makeRoom(2, "lab", 32)];
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "ex-101", subjectId: 1, sessionType: "exercise_computer", groupLabel: "1", instructorIds: [1], studentGroupId: 101, groupHierarchyIds: [1, 101], ancestorGroupIds: [101, 1] }),
    makeActivity({ occurrenceId: "ex-102", subjectId: 1, sessionType: "exercise_computer", groupLabel: "2", instructorIds: [2], studentGroupId: 102, groupHierarchyIds: [1, 102], ancestorGroupIds: [102, 1] }),
  ];
  const { candidates } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  const result = await new HighsTimetableOptimizer().solve(
    { slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS },
    { timeLimitMs: 10000 },
  );
  assert.equal(result.status, "optimal");
  if (result.status !== "optimal") return;

  const hierarchy = new Map<number, number[]>([[101, [1, 101]], [102, [1, 102]]]);
  assert.deepEqual(validateSolverResult(activities, candidates, result.assignments, hierarchy, slots), []);

  // A parent lecture, by contrast, still blocks its children.
  const lecture: SolverActivity = makeActivity({
    occurrenceId: "lec-1", subjectId: 2, sessionType: "lecture", groupLabel: "", instructorIds: [3],
    studentGroupId: 1, groupHierarchyIds: [1, 101, 102], ancestorGroupIds: [1],
  });
  const withParent = [lecture, activities[0]];
  const parentHierarchy = new Map<number, number[]>([[1, [1, 101, 102]], [101, [1, 101]]]);
  const collided = [
    { occurrenceId: "lec-1", candidateId: "x", roomId: 9, slotId: slots[0].id },
    { occurrenceId: "ex-101", candidateId: "y", roomId: 1, slotId: slots[0].id },
  ];
  const failures = validateSolverResult(withParent, [], collided, parentHierarchy, slots);
  assert.ok(failures.some((f) => f.code === "GROUP_CONFLICT"), "parent lecture must conflict with a child's exercise");
});

test("overlapping-but-distinct slots are treated as a real conflict", () => {
  // Candidate slots overlap in wall-clock time, so exclusivity cannot key on slotId equality:
  // 08:15-10:00 and 09:15-11:00 are different ids but the same room cannot host both.
  const slots = defaultSlots();
  const first = slots.find((s) => s.dayOfWeek === 1 && s.startTime === "08:15")!;
  const overlapping = slots.find((s) => s.dayOfWeek === 1 && s.startTime === "09:15")!;
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "A", subjectId: 1, sessionType: "lecture", groupLabel: "", instructorIds: [5] }),
    makeActivity({ occurrenceId: "B", subjectId: 2, sessionType: "lecture", groupLabel: "", instructorIds: [5] }),
  ];
  const assignments = [
    { occurrenceId: "A", candidateId: "a", roomId: 1, slotId: first.id },
    { occurrenceId: "B", candidateId: "b", roomId: 1, slotId: overlapping.id },
  ];
  const codes = validateSolverResult(activities, [], assignments, new Map(), slots).map((f) => f.code);
  assert.ok(codes.includes("ROOM_CONFLICT"), "same room across overlapping times must be flagged");
  assert.ok(codes.includes("INSTRUCTOR_CONFLICT"), "same instructor across overlapping times must be flagged");
});

// ── generateVersion faculty scoping ────────────────────────────────────────
//
// `workloads[].subjectId` and `requirements[].instructorIds` arrive straight off the request body.
// Both must be resolved against the CALLER's faculty: an unscoped lookup would let a faculty manager
// drive their generation from another faculty's `weeklyHours`, or pin another faculty's staff onto
// persisted entries. Mirrors the guards `updateEntry`/`approveChangeRequest` already apply.

/** Minimal TimetableService wiring: only the collaborators generateVersion touches before it bails. */
async function makeScopedService(overrides: {
  facultySubjectIds: number[];
  assistantFacultyById: Record<number, number>;
}) {
  const subjectRepo = {
    findById: async (id: number) => Ok({ id, weeklyHours: { lecture: 2 }, facultyId: 999 } as never),
    findByFaculty: async () => Ok(overrides.facultySubjectIds.map((id) => ({ id, weeklyHours: { lecture: 2 } })) as never),
  };
  const assistantRepo = {
    findById: async (id: number) => Ok({ id, facultyId: overrides.assistantFacultyById[id] ?? 999 } as never),
    // The faculty-scoped guard reads the caller's roster once rather than one `findById` per
    // instructor, so an id absent from this list is by definition another faculty's.
    findByFaculty: async (facultyId: number) => Ok(
      Object.entries(overrides.assistantFacultyById)
        .filter(([, f]) => f === facultyId)
        .map(([id]) => ({ id: Number(id), facultyId })) as never,
    ),
  };
  const roomRepo = { findRoomsByFaculty: async () => Ok([makeRoom(1, "lecture_hall")]) };
  const noopLogger = { info() {}, warn() {}, error() {}, debug() {} };
  // Imported lazily: `TimetableService` pulls in `shared/config`, which reads env at import time.
  const { TimetableService } = await import("../src/Application/services/timetable/TimetableService");
  return new TimetableService(
    {} as never, roomRepo as never, assistantRepo as never, subjectRepo as never,
    {} as never, {} as never, new HighsTimetableOptimizer(), noopLogger as never,
  );
}

test("generateVersion: a workload naming another faculty's subject is rejected, not silently used", async () => {
  // Faculty 1 owns subject 10 only; the request asks for subject 77 (another faculty's).
  const service = await makeScopedService({ facultySubjectIds: [10], assistantFacultyById: { 100: 1 } });
  const result = await service.generateVersion(1, 1, {
    studyProgramId: 1, semester: 1, academicYear: "2025/2026", requirements: [],
    workloads: [{ subjectId: 77, studentCount: 30, instructorIds: [100] }],
  } as never);

  assert.equal(result.ok, false, "a cross-faculty subjectId must not produce a schedule");
  if (result.ok) return;
  assert.match(JSON.stringify(result), /SUBJECT_NOT_FOUND/);
});

test("generateVersion: an instructor from another faculty is rejected before generating", async () => {
  // Subject 10 is in-faculty, but instructor 500 belongs to faculty 999.
  const service = await makeScopedService({ facultySubjectIds: [10], assistantFacultyById: { 500: 999 } });
  const result = await service.generateVersion(1, 1, {
    semester: 1, academicYear: "2025/2026",
    requirements: [{ subjectId: 10, sessionType: "lecture", groupCount: 1, instructorIds: [500] }],
  } as never);

  assert.equal(result.ok, false, "a cross-faculty instructorId must not reach the solver or be persisted");
  if (result.ok) return;
  assert.match(JSON.stringify(result), /TIMETABLE_INSTRUCTOR_NOT_FOUND/);
});

// `createEntry` takes `roomId`/`instructorIds` straight off the request body, exactly like
// `updateEntry`. Verifying the version belongs to the caller's faculty says nothing about those
// ids, so without the same guard an FM could pin another faculty's room/staff into their own
// timetable — and since collisions are checked per `versionId`, the owning faculty would never
// see the clash.
test("createEntry: an instructor from another faculty is rejected, not silently persisted", async () => {
  const service = await makeScopedService({ facultySubjectIds: [10], assistantFacultyById: { 500: 999 } });
  let created = false;
  // Version 5 belongs to the caller's faculty (1); only the body's instructor is foreign.
  (service as never as { repo: unknown }).repo = {
    findVersionById: async () => Ok({ id: 5, facultyId: 1, status: "draft" }),
    createEntry: async () => { created = true; return Ok({ id: 1 }); },
  };

  const result = await service.createEntry(1, 1, 5, {
    subjectId: 10, sessionType: "lecture", dayOfWeek: 1,
    startTime: "09:00", endTime: "11:00", roomId: null, instructorIds: [500],
  } as never);

  assert.equal(result.ok, false, "a cross-faculty instructorId must be rejected");
  assert.equal(created, false, "the entry must not be written when scoping fails");
  assert.match(JSON.stringify(result), /TIMETABLE_INSTRUCTOR_NOT_FOUND/);
});

test("createEntry: a room from another faculty is rejected, not silently persisted", async () => {
  const service = await makeScopedService({ facultySubjectIds: [10], assistantFacultyById: { 100: 1 } });
  let created = false;
  // `makeScopedService`'s roomRepo only owns room 1; room 55 is another faculty's.
  (service as never as { repo: unknown }).repo = {
    findVersionById: async () => Ok({ id: 5, facultyId: 1, status: "draft" }),
    createEntry: async () => { created = true; return Ok({ id: 1 }); },
  };

  const result = await service.createEntry(1, 1, 5, {
    subjectId: 10, sessionType: "lecture", dayOfWeek: 1,
    startTime: "09:00", endTime: "11:00", roomId: 55, instructorIds: [100],
  } as never);

  assert.equal(result.ok, false, "a cross-faculty roomId must be rejected");
  assert.equal(created, false, "the entry must not be written when scoping fails");
  assert.match(JSON.stringify(result), /ROOM_NOT_FOUND/);
});

test("generateVersion request guard: a realistic multi-subject fond semester is not rejected outright", async () => {
  // The guard bounds each workload from its own `studentCount` rather than charging every workload
  // the studentCount=2000 worst case — which rejected any request with 3+ workloads, including this
  // 5-subject/30-student semester that really expands to ~20 groups.
  const { generateVersionBodySchema } = await import("../src/Presentation/schemas/timetableSchemas");
  const workloads = Array.from({ length: 5 }, (_, i) => ({
    subjectId: i + 1, studentCount: 30, instructorIds: [100],
  }));

  const parsed = generateVersionBodySchema.safeParse({
    studyProgramId: 1, semester: 1, academicYear: "2025/2026", requirements: [], workloads,
  });
  assert.equal(parsed.success, true, "5 small subjects must be generatable in one pass");

  // The 300-group ceiling still holds for genuinely oversized requests.
  const huge = generateVersionBodySchema.safeParse({
    studyProgramId: 1, semester: 1, academicYear: "2025/2026", requirements: [],
    workloads: Array.from({ length: 20 }, (_, i) => ({ subjectId: i + 1, studentCount: 2000, instructorIds: [100] })),
  });
  assert.equal(huge.success, false, "20 x 2000-student subjects must still be rejected");
});
