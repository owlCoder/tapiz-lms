import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

import { buildCandidateSlots, generateCandidates, schoolHoursToMinutes } from "../src/Application/services/timetable/solver/candidateGeneration";
import { HighsTimetableOptimizer } from "../src/Application/services/timetable/solver/HighsTimetableOptimizer";
import { runStaticDiagnostics } from "../src/Application/services/timetable/solver/diagnostics";
import { validateSolverResult } from "../src/Application/services/timetable/solver/validateResult";
import { DEFAULT_OBJECTIVE_WEIGHTS, type SolverActivity, type SolverSlot } from "../src/Application/services/timetable/solver/TimetableOptimizer";
import { expandWorkloadToRequirements } from "../src/Application/services/timetable/solver/workloadExpansion";
import { generateFacultyScheduleBodySchema } from "../src/presentation/schemas/timetable/timetableSchemas";
import type { RoomDto } from "../src/Domain/dto/resourceBooking/ResourceBookingDto";
import { Ok } from "../src/shared/result";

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

test("room affinity: primary rooms are cheaper while compatible overflow remains available", () => {
  const slots = defaultSlots();
  const activities: SolverActivity[] = [
    makeActivity({
      occurrenceId: "AFFINITY",
      subjectId: 1,
      sessionType: "exercise_auditory",
      groupLabel: "1",
      instructorIds: [100],
      preferredRoomIds: [2],
    }),
  ];
  // Room 1 is tighter by capacity and would normally be the first candidate. Affinity must keep
  // room 2 primary without turning room 1 into a hard exclusion.
  const rooms = [makeRoom(1, "classroom", 20), makeRoom(2, "classroom", 40)];
  const { candidates } = generateCandidates({
    slots,
    activities,
    rooms,
    teacherAvailability: [],
    roomAvailability: [],
    weights: DEFAULT_OBJECTIVE_WEIGHTS,
    maxRoomsPerActivity: 2,
  });

  const mondayMorning = slots.find((slot) => slot.dayOfWeek === 1 && slot.startTime === "08:15")!;
  const primary = candidates.find((candidate) => candidate.slotId === mondayMorning.id && candidate.roomId === 2);
  const overflow = candidates.find((candidate) => candidate.slotId === mondayMorning.id && candidate.roomId === 1);
  assert.ok(primary, "the preferred room must survive room-candidate pruning");
  assert.ok(overflow, "a compatible non-primary room must remain as overflow capacity");
  assert.equal(primary.penalty, 0);
  assert.equal(overflow.penalty, DEFAULT_OBJECTIVE_WEIGHTS.roomOverflow);
});

test("room affinity: no declared affinity preserves capacity-first room selection and zero penalty", () => {
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "classroom", 20), makeRoom(2, "classroom", 40)];
  const activities = [makeActivity({
    occurrenceId: "NEUTRAL", subjectId: 1, sessionType: "exercise_auditory", groupLabel: "1", instructorIds: [100],
  })];
  const { candidates } = generateCandidates({
    slots,
    activities,
    rooms,
    teacherAvailability: [],
    roomAvailability: [],
    weights: DEFAULT_OBJECTIVE_WEIGHTS,
    maxRoomsPerActivity: 1,
  });

  assert.ok(candidates.length > 0);
  assert.ok(candidates.every((candidate) => candidate.roomId === 1));
  const mondayMorning = slots.find((slot) => slot.dayOfWeek === 1 && slot.startTime === "08:15")!;
  assert.ok(candidates
    .filter((candidate) => candidate.slotId === mondayMorning.id)
    .every((candidate) => candidate.penalty === 0));
});

test("faculty batch shape: PR, RA and SIIT winter years share one conflict-free solve", async () => {
  // Representative faculty pass: four winter cohorts (semesters 1/3/5/7) for each of three large
  // computing programs. Occurrence and group ids are globally unique, while instructors and rooms
  // intentionally cross program boundaries. This is the exact solver shape a future batch API must
  // submit in one call; solving three independent versions could not enforce these shared-resource
  // constraints.
  const programs = [
    { key: "PR", preferredRoomIds: [1, 4] },
    { key: "RA", preferredRoomIds: [2, 5] },
    { key: "SIIT", preferredRoomIds: [3, 6] },
  ];
  const winterSemesters = [1, 3, 5, 7];
  const activities: SolverActivity[] = [];
  let subjectId = 1;
  let groupId = 100;
  for (const [programIndex, program] of programs.entries()) {
    for (const semester of winterSemesters) {
      const cohortId = groupId++;
      // Instructor 900 teaches one lecture on every program, exercising the cross-program hard
      // conflict. Exercises have program/year staff but compete for the same faculty labs.
      activities.push(makeActivity({
        occurrenceId: `${program.key}-S${semester}-L`,
        subjectId: subjectId++,
        sessionType: "lecture",
        groupLabel: "SVI",
        instructorIds: [900],
        requiredCapacity: 120,
        studentGroupId: cohortId,
        groupHierarchyIds: [cohortId],
        ancestorGroupIds: [cohortId],
        preferredRoomIds: program.preferredRoomIds,
      }));
      activities.push(makeActivity({
        occurrenceId: `${program.key}-S${semester}-V`,
        subjectId: subjectId++,
        sessionType: "exercise_computer",
        groupLabel: "1",
        instructorIds: [1000 + programIndex * 10 + semester],
        requiredCapacity: 16,
        studentGroupId: cohortId,
        groupHierarchyIds: [cohortId],
        ancestorGroupIds: [cohortId],
        preferredRoomIds: program.preferredRoomIds,
      }));
    }
  }

  const rooms = [
    makeRoom(1, "lecture_hall", 200), makeRoom(2, "lecture_hall", 200), makeRoom(3, "lecture_hall", 200),
    makeRoom(4, "lab", 20), makeRoom(5, "lab", 20), makeRoom(6, "lab", 20),
  ];
  const slots = defaultSlots();
  const { candidates, unplaceable } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  assert.deepEqual(unplaceable, []);

  const result = await new HighsTimetableOptimizer().solve(
    { slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS },
    { timeLimitMs: 20000 },
  );
  assert.ok(result.status === "optimal" || result.status === "timelimit", `unexpected ${result.status}`);
  if (result.status !== "optimal" && result.status !== "timelimit") return;
  assert.deepEqual(result.unscheduled, [], "all 24 representative sessions should fit");
  assert.equal(result.assignments.length, activities.length);
  assert.deepEqual(
    validateSolverResult(activities, candidates, result.assignments, new Map(), slots),
    [],
    "one faculty solve must have no room, instructor or cohort overlap across programs",
  );
});

test("timetableGenerateFacultySchedule: PR, RA and SIIT persist as one atomic, partitioned batch", async () => {
  const capturedBatches: unknown[][] = [];
  const repo = {
    findTeacherAvailabilityForAssistants: async () => Ok([]),
    findRoomAvailabilityForRooms: async () => Ok([]),
    findGroupRelationsMany: async () => Ok(new Map()),
    findStudentGroupsByFaculty: async () => Ok([]),
    createVersionBatch: async (items: Array<{ version: { studyProgramId: number; semester: number }; entries: Array<{ occurrenceKey?: string }> }>) => {
      capturedBatches.push(items);
      return Ok(items.map((item, index) => ({
        id: index + 1,
        facultyId: 1,
        studyProgramId: item.version.studyProgramId,
        semester: item.version.semester,
        academicYear: "2026/2027",
        status: "draft",
        label: "",
        generatedAt: new Date(),
        publishedAt: null,
        createdByUserId: 77,
        createdAt: new Date(),
      })) as never);
    },
  };
  const roomRepo = {
    findRoomsByFaculty: async () => Ok([
      makeRoom(1, "lecture_hall", 200),
      makeRoom(2, "lecture_hall", 200),
      makeRoom(3, "lecture_hall", 200),
    ]),
  };
  const assistantRepo = {
    findById: async () => Ok({ id: 900, facultyId: 1 } as never),
    findByFaculty: async () => Ok([{ id: 900, facultyId: 1 }] as never),
  };
  const subjectRepo = {
    findById: async (id: number) => Ok({ id, weeklyHours: { lecture: 2 } } as never),
    findByFaculty: async () => Ok([1, 2, 3].map((id) => ({ id, weeklyHours: { lecture: 2 } })) as never),
  };
  const studyProgramRepo = {
    findById: async (id: number) => Ok({ id, facultyId: 1, isActive: true } as never),
  };
  const noopLogger = { info() {}, warn() {}, error() {}, debug() {} };
  const { TimetableService } = await import("../src/Application/services/timetable/TimetableService");
  const service = new TimetableService(
    repo as never,
    roomRepo as never,
    assistantRepo as never,
    subjectRepo as never,
    studyProgramRepo as never,
    {} as never,
    new HighsTimetableOptimizer(),
    noopLogger as never,
  );

  const result = await service.generateFacultySchedule(1, 77, {
    academicYear: "2026/2027",
    plans: ["PR", "RA", "SIIT"].map((label, index) => ({
      studyProgramId: index + 1,
      semester: 1,
      label,
      preferredRoomIds: [index + 1],
      requirements: [{
        subjectId: index + 1,
        sessionType: "lecture" as const,
        groupCount: 1,
        instructorIds: [900],
        expectedStudents: 100,
      }],
    })),
    solverTimeLimitMs: 10000,
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.status, "generated");
  if (result.value.status !== "generated") return;
  assert.equal(result.value.versions.length, 3);
  assert.equal(capturedBatches.length, 1, "all versions must cross the repository transaction boundary together");
  const batch = capturedBatches[0] as Array<{ entries: Array<{ occurrenceKey: string; dayOfWeek: number; startTime: string }> }>;
  assert.deepEqual(batch.map((item) => item.entries.length), [1, 1, 1]);
  assert.deepEqual(batch.map((item) => item.entries[0].occurrenceKey.split(":")[0]), ["p0", "p1", "p2"]);
  assert.equal(new Set(batch.map((item) => `${item.entries[0].dayOfWeek}:${item.entries[0].startTime}`)).size, 3, "shared instructor must not overlap across plans");
});

test("generateFacultySchedule schema excludes v1 lock inheritance and duplicate plans", () => {
  const plan = {
    studyProgramId: 1,
    semester: 1,
    requirements: [{ subjectId: 1, sessionType: "lecture", groupCount: 1, instructorIds: [1] }],
  };
  assert.equal(generateFacultyScheduleBodySchema.safeParse({
    academicYear: "2026/2027",
    plans: [{ ...plan, basedOnVersionId: 10 }, { ...plan, studyProgramId: 2 }],
  }).success, false, "batch plans must reject basedOnVersionId until cross-version locks are defined");
  assert.equal(generateFacultyScheduleBodySchema.safeParse({
    academicYear: "2026/2027",
    plans: [plan, plan],
  }).success, false, "a program/semester tuple must appear only once in a faculty batch");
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

  const lectures = requirements.filter((r) => r.sessionType === "lecture");
  assert.equal(lectures.length, 1, "lectures always collapse to a single SVI group");
  assert.equal(lectures[0].groupCount, 1);

  // 70 students / 32 max per auditory group (Član 4.11) => ceil(70/32) = 3 groups. Emitted as three
  // separate requirements (one per parallel cohort) rather than one requirement of groupCount 3, so
  // each can be bound to its own student group.
  const exercises = requirements.filter((r) => r.sessionType === "exercise_auditory");
  assert.equal(exercises.length, 3);
  assert.ok(exercises.every((r) => r.groupCount === 1));
});

test("expandWorkloadToRequirements: computer/lab exercises use the stricter 16-student cap", () => {
  const requirements = expandWorkloadToRequirements({
    subjectId: 7,
    weeklyHours: { exercise_computer: 2 },
    studentCount: 33,
    instructorIds: [],
  });
  // 33 / 16 (Član 4.12) => ceil = 3, one requirement per parallel cohort.
  const exercises = requirements.filter((r) => r.sessionType === "exercise_computer");
  assert.equal(exercises.length, 3);
  assert.ok(exercises.every((r) => r.groupCount === 1));
});

test("expandWorkloadToRequirements: each exercise cohort binds to its own student group", () => {
  // Lectures stay on the parent cohort ("SVI"); exercises take a child group each. Binding every
  // exercise group to the parent instead charged one cohort with all parallel groups' hours, which
  // made a plain 5-subject semester read as 77 school hours/week against a 40-hour ceiling.
  const requirements = expandWorkloadToRequirements({
    subjectId: 5,
    weeklyHours: { lecture: 2, exercise_computer: 2 },
    studentCount: 90,
    instructorIds: [1],
    studentGroupId: 100,
    exerciseGroupIds: [101, 102, 103, 104, 105, 106],
  });

  const lecture = requirements.find((r) => r.sessionType === "lecture");
  assert.equal(lecture!.studentGroupId, 100, "a lecture is held for the whole cohort");

  // 90 / 16 => 6 computer groups, each on a distinct child group.
  const exercises = requirements.filter((r) => r.sessionType === "exercise_computer");
  assert.equal(exercises.length, 6);
  assert.deepEqual(exercises.map((r) => r.studentGroupId), [101, 102, 103, 104, 105, 106]);
});

test("expandWorkloadToRequirements: without child groups, exercises fall back to the parent", () => {
  // Keeps the previous behavior for callers that never modelled a group hierarchy.
  const requirements = expandWorkloadToRequirements({
    subjectId: 6,
    weeklyHours: { exercise_auditory: 2 },
    studentCount: 40,
    instructorIds: [1],
    studentGroupId: 200,
  });
  const exercises = requirements.filter((r) => r.sessionType === "exercise_auditory");
  assert.equal(exercises.length, 2);
  assert.ok(exercises.every((r) => r.studentGroupId === 200));
});

test("expandWorkloadToRequirements: a declared group list wins over the headcount split", () => {
  // FTN's PR year runs 9 exercise groups over ~150 students (~17 each). Deriving the count purely
  // from the 32/16 caps would give 5 auditorne groups and silently reschedule the whole year.
  const requirements = expandWorkloadToRequirements({
    subjectId: 11,
    weeklyHours: { exercise_computer: 2 },
    studentCount: 150,
    instructorIds: [1],
    studentGroupId: 300,
    exerciseGroupIds: [301, 302, 303, 304, 305, 306, 307, 308, 309],
  });
  const exercises = requirements.filter((r) => r.sessionType === "exercise_computer");
  assert.equal(exercises.length, 9, "one računarske session per declared group, not ceil(150/16)=10");
  assert.deepEqual(exercises.map((r) => r.studentGroupId), [301, 302, 303, 304, 305, 306, 307, 308, 309]);
});

test("expandWorkloadToRequirements: auditorne vežbe merge several groups into one room", () => {
  // The "3,4 → НТП-316" pattern from the official schedules: 8 groups of 16 pair up under the
  // 32-student auditorne cap, giving 4 shared sessions of 32 rather than 8 parallel ones.
  const requirements = expandWorkloadToRequirements({
    subjectId: 12,
    weeklyHours: { exercise_auditory: 2 },
    studentCount: 128,
    instructorIds: [1],
    studentGroupId: 400,
    exerciseGroupIds: [401, 402, 403, 404, 405, 406, 407, 408],
  });
  const exercises = requirements.filter((r) => r.sessionType === "exercise_auditory");
  assert.equal(exercises.length, 4, "8 groups of 16 pair up into 4 sessions of 32");
  assert.deepEqual(exercises[0].coSeatedGroupIds, [401, 402]);
  assert.equal(exercises[0].studentGroupId, 401, "the first group carries the session");
  assert.equal(exercises[0].expectedStudents, 32, "seat demand is the sum of both groups");
});

test("expandWorkloadToRequirements: three small groups share one room, as in \"7,8,9 → 108\"", () => {
  // A program with ~10-student groups fits 3 under the 32-student cap — the exact shape printed in
  // the semester-1 schedule ("7,8,9  12:30-14:00  108  ауд.вежбе").
  const requirements = expandWorkloadToRequirements({
    subjectId: 16,
    weeklyHours: { exercise_auditory: 2 },
    studentCount: 90,
    instructorIds: [1],
    studentGroupId: 600,
    exerciseGroupIds: [601, 602, 603, 604, 605, 606, 607, 608, 609],
  });
  const exercises = requirements.filter((r) => r.sessionType === "exercise_auditory");
  assert.equal(exercises.length, 3, "9 groups of 10 batch 3-at-a-time");
  assert.deepEqual(exercises[0].coSeatedGroupIds, [601, 602, 603]);
  assert.deepEqual(exercises[2].coSeatedGroupIds, [607, 608, 609]);
});

test("expandWorkloadToRequirements: računarske vežbe never merge, one group per lab", () => {
  // A lab seat is a workstation, so two groups cannot share the slot no matter how small they are.
  const requirements = expandWorkloadToRequirements({
    subjectId: 13,
    weeklyHours: { exercise_computer: 2 },
    studentCount: 40,
    instructorIds: [1],
    studentGroupId: 500,
    exerciseGroupIds: [501, 502, 503, 504],
  });
  const exercises = requirements.filter((r) => r.sessionType === "exercise_computer");
  assert.equal(exercises.length, 4);
  assert.ok(exercises.every((r) => r.coSeatedGroupIds == null), "no lab session is shared");
});

test("expandWorkloadToRequirements: a program's own group size overrides the Pravilnik default", () => {
  // A program running groups of 10 splits a 60-student year into 6, not the 2 that the 32-student
  // legal ceiling would imply.
  const requirements = expandWorkloadToRequirements({
    subjectId: 14,
    weeklyHours: { exercise_auditory: 2 },
    studentCount: 60,
    instructorIds: [1],
    groupSizes: { exercise_auditory: 10 },
  });
  assert.equal(requirements.filter((r) => r.sessionType === "exercise_auditory").length, 6);
});

test("expandWorkloadToRequirements: a group size above the Pravilnik cap is clamped, not honored", () => {
  // The cap is a legal ceiling — a program may schedule smaller groups, never larger.
  const requirements = expandWorkloadToRequirements({
    subjectId: 15,
    weeklyHours: { exercise_computer: 2 },
    studentCount: 64,
    instructorIds: [1],
    groupSizes: { exercise_computer: 40 },
  });
  assert.equal(requirements.filter((r) => r.sessionType === "exercise_computer").length, 4, "clamped to 16 => 64/16");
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
  const { generateVersionBodySchema } = await import("../src/presentation/schemas/timetable/timetableSchemas");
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

// ── Partial schedules & capacity diagnostics ────────────────────────────────

test("partial solve: an over-subscribed semester yields a schedule plus a shortfall list, not infeasible", async () => {
  // 12 subjects x (2h lecture for everyone + 2h exercise for group 2) = 48 school hours/week for
  // group 2, against a 40-hour ceiling. Before slack variables this returned bare `infeasible` and
  // the FM saw an empty screen with no way to tell which sessions to cut.
  const activities: SolverActivity[] = [];
  for (let s = 1; s <= 12; s++) {
    activities.push(makeActivity({
      occurrenceId: `L${s}`, subjectId: s, sessionType: "lecture", groupLabel: "", instructorIds: [100 + s],
      studentGroupId: 1, groupHierarchyIds: [1, 2], ancestorGroupIds: [1],
    }));
    activities.push(makeActivity({
      occurrenceId: `E${s}`, subjectId: s, sessionType: "exercise_auditory", groupLabel: "1", instructorIds: [200 + s],
      studentGroupId: 2, groupHierarchyIds: [1, 2], ancestorGroupIds: [1, 2],
    }));
  }
  const rooms = [makeRoom(1, "lecture_hall", 200), makeRoom(2, "lecture_hall", 200), makeRoom(3, "classroom", 40), makeRoom(4, "classroom", 40)];
  const slots = defaultSlots();
  const { candidates } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });

  const result = await new HighsTimetableOptimizer().solve(
    { slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS }, { timeLimitMs: 20000 },
  );

  assert.ok(result.status === "optimal" || result.status === "timelimit", `expected a partial solution, got ${result.status}`);
  if (result.status !== "optimal" && result.status !== "timelimit") return;
  assert.ok(result.assignments.length > 0, "a partial schedule must still place most sessions");
  assert.ok(result.unscheduled.length > 0, "the sessions that did not fit must be reported");
  assert.equal(
    result.assignments.length + result.unscheduled.length, activities.length,
    "every activity is either placed or explicitly reported as unscheduled",
  );

  // The placed subset must still satisfy every hard constraint.
  const failures = validateSolverResult(activities, candidates, result.assignments, new Map(), slots, result.unscheduled);
  assert.deepEqual(failures, [], "a partial schedule must never contain a real conflict");
});

test("partial solve: dropping a session is never traded for a nicer slot", async () => {
  // Two activities that both fit comfortably — the unscheduled penalty must dominate the Saturday
  // and late-slot weights, so neither is dropped to avoid an unattractive placement.
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "lecture_hall")];
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "A", subjectId: 1, sessionType: "lecture", groupLabel: "", instructorIds: [1] }),
    makeActivity({ occurrenceId: "B", subjectId: 2, sessionType: "lecture", groupLabel: "", instructorIds: [1] }),
  ];
  const { candidates } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  const result = await new HighsTimetableOptimizer().solve(
    { slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS }, { timeLimitMs: 5000 },
  );
  assert.equal(result.status, "optimal");
  if (result.status !== "optimal") return;
  assert.deepEqual(result.unscheduled, [], "nothing may be dropped when everything fits");
  assert.equal(result.assignments.length, 2);
});

test("partial solve: a locked entry is never silently dropped", async () => {
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "classroom")];
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "pinned", subjectId: 1, sessionType: "exercise_auditory", groupLabel: "", instructorIds: [1], locked: { roomId: 1, slotId: slots[0].id } }),
  ];
  const { candidates } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  const result = await new HighsTimetableOptimizer().solve(
    { slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS }, { timeLimitMs: 5000 },
  );
  assert.equal(result.status, "optimal");
  if (result.status !== "optimal") return;
  assert.deepEqual(result.unscheduled, [], "a pinned entry must have no slack variable at all");
  assert.equal(result.assignments.length, 1);
});

test("capacity diagnostics: a group over its weekly hour ceiling is named with the exact excess", async () => {
  const { runCapacityDiagnostics } = await import("../src/Application/services/timetable/solver/capacityDiagnostics");
  // 21 x 2 = 42 school hours for group 1, against 8 x 5 = 40.
  const activities: SolverActivity[] = Array.from({ length: 21 }, (_, i) => makeActivity({
    occurrenceId: `A${i}`, subjectId: i + 1, sessionType: "lecture", groupLabel: "", instructorIds: [i + 1],
    studentGroupId: 1, groupHierarchyIds: [1], ancestorGroupIds: [1],
  }));
  const diagnostics = runCapacityDiagnostics({
    activities, rooms: [makeRoom(1, "lecture_hall", 200)], teachingDays: 5,
  });
  const overload = diagnostics.find((d) => d.code === "GROUP_WEEKLY_OVERLOAD");
  assert.ok(overload, "an over-loaded group must be reported before solving");
  assert.match(overload!.message, /42/, "the message must state the actual weekly load");
  assert.match(overload!.message, /40/, "the message must state the ceiling");
});

test("capacity diagnostics: a session type with no compatible room is reported", async () => {
  const { runCapacityDiagnostics } = await import("../src/Application/services/timetable/solver/capacityDiagnostics");
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "lab", subjectId: 1, sessionType: "exercise_computer", groupLabel: "", instructorIds: [1] }),
  ];
  // Only a lecture hall exists — computer exercises require a lab.
  const diagnostics = runCapacityDiagnostics({ activities, rooms: [makeRoom(1, "lecture_hall", 200)], teachingDays: 5 });
  assert.ok(diagnostics.some((d) => d.code === "NO_COMPATIBLE_ROOM"), "a missing room type must be named");
});

test("capacity diagnostics: a feasible semester produces no false alarms", async () => {
  const { runCapacityDiagnostics } = await import("../src/Application/services/timetable/solver/capacityDiagnostics");
  const activities: SolverActivity[] = [];
  for (let s = 1; s <= 5; s++) {
    activities.push(makeActivity({
      occurrenceId: `L${s}`, subjectId: s, sessionType: "lecture", groupLabel: "", instructorIds: [100 + s],
      requiredCapacity: 90, studentGroupId: 1, groupHierarchyIds: [1, 2], ancestorGroupIds: [1],
    }));
    activities.push(makeActivity({
      occurrenceId: `E${s}`, subjectId: s, sessionType: "exercise_auditory", groupLabel: "1", instructorIds: [200 + s],
      requiredCapacity: 32, studentGroupId: 2, groupHierarchyIds: [1, 2], ancestorGroupIds: [1, 2],
    }));
  }
  const rooms = [makeRoom(1, "lecture_hall", 200), makeRoom(2, "lecture_hall", 200), makeRoom(3, "classroom", 40), makeRoom(4, "classroom", 40)];
  assert.deepEqual(runCapacityDiagnostics({ activities, rooms, teachingDays: 5 }), []);
});

test("daily cap is charged in school hours, not clock hours", async () => {
  // 5 two-hour activities for one group = 10 časova; at most 8 may land on any single day. The old
  // clock-hour reading charged each block 1.75h instead of 2 časa, so it admitted days the
  // Pravilnik does not.
  const slots = defaultSlots();
  const rooms = Array.from({ length: 5 }, (_, i) => makeRoom(i + 1, "lecture_hall"));
  const activities: SolverActivity[] = Array.from({ length: 5 }, (_, i) => makeActivity({
    occurrenceId: `A${i}`, subjectId: i + 1, sessionType: "lecture", groupLabel: "", instructorIds: [i + 1],
    studentGroupId: 1, groupHierarchyIds: [1], ancestorGroupIds: [1],
  }));
  const { candidates } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  const result = await new HighsTimetableOptimizer().solve(
    { slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS }, { timeLimitMs: 10000 },
  );
  assert.ok(result.status === "optimal" || result.status === "timelimit");
  if (result.status !== "optimal" && result.status !== "timelimit") return;

  const slotById = new Map(slots.map((s) => [s.id, s]));
  const hoursPerDay = new Map<number, number>();
  for (const a of result.assignments) {
    const day = slotById.get(a.slotId)!.dayOfWeek;
    hoursPerDay.set(day, (hoursPerDay.get(day) ?? 0) + 2);
  }
  for (const [day, hours] of hoursPerDay) {
    assert.ok(hours <= 8, `day ${day} carries ${hours} časova, over the 8-čas cap`);
  }
});

// ── Compactness & preferences ──────────────────────────────────────────────

test("compactness: a group's day is packed together instead of split across the extremes", async () => {
  // Four sessions for one group. Without a compactness term the solver was indifferent between
  // 08:15-13:00 and 07:00 + a long hole + 19:15, and real semesters came out with 13-17h of weekly
  // gaps. The midday bias must keep the occupied window tight.
  const slots = defaultSlots();
  const rooms = Array.from({ length: 4 }, (_, i) => makeRoom(i + 1, "lecture_hall", 200));
  const activities: SolverActivity[] = Array.from({ length: 4 }, (_, i) => makeActivity({
    occurrenceId: `A${i}`, subjectId: i + 1, sessionType: "lecture", groupLabel: "", instructorIds: [i + 1],
    studentGroupId: 1, groupHierarchyIds: [1], ancestorGroupIds: [1],
  }));
  const { candidates } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  const result = await new HighsTimetableOptimizer().solve(
    { slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS }, { timeLimitMs: 15000 },
  );
  assert.ok(result.status === "optimal" || result.status === "timelimit");
  if (result.status !== "optimal" && result.status !== "timelimit") return;

  const slotById = new Map(slots.map((s) => [s.id, s]));
  const toMin = (time: string) => { const [h, m] = time.split(":").map(Number); return h * 60 + m; };
  const perDay = new Map<number, { start: number; end: number }[]>();
  for (const a of result.assignments) {
    const slot = slotById.get(a.slotId)!;
    const list = perDay.get(slot.dayOfWeek) ?? [];
    list.push({ start: toMin(slot.startTime), end: toMin(slot.endTime) });
    perDay.set(slot.dayOfWeek, list);
  }
  for (const [day, blocks] of perDay) {
    blocks.sort((a, b) => a.start - b.start);
    const span = blocks[blocks.length - 1].end - blocks[0].start;
    const busy = blocks.reduce((total, b) => total + (b.end - b.start), 0);
    const gapHours = (span - busy) / 60;
    // Two 105-minute blocks on the canonical hourly spine leave at most a token gap when adjacent.
    assert.ok(gapHours <= 2, `day ${day} has ${gapHours.toFixed(1)}h of gaps, expected a compact day`);
  }
});

test("compactness adds no new variables, so solve time is unchanged", async () => {
  // The exact big-M span formulation was measured at ~123s on this shape (vs ~1s), which is why the
  // separable midday cost is used instead. Guard the property that makes it cheap: the model has
  // exactly one variable per candidate plus the unscheduled slacks, and nothing more.
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "lecture_hall", 200), makeRoom(2, "classroom", 40)];
  const activities: SolverActivity[] = Array.from({ length: 6 }, (_, i) => makeActivity({
    occurrenceId: `A${i}`, subjectId: i + 1, sessionType: "lecture", groupLabel: "", instructorIds: [i + 1],
    studentGroupId: 1, groupHierarchyIds: [1], ancestorGroupIds: [1],
  }));
  const { candidates } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  const result = await new HighsTimetableOptimizer().solve(
    { slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS }, { timeLimitMs: 15000 },
  );
  assert.equal(result.metrics.variableCount, candidates.length, "compactness must not introduce model variables");
});

test("compactness can be switched off via its weight", async () => {
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "lecture_hall", 200)];
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "A", subjectId: 1, sessionType: "lecture", groupLabel: "", instructorIds: [1] }),
  ];
  const weights = { ...DEFAULT_OBJECTIVE_WEIGHTS, compactness: 0 };
  const { candidates } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights,
  });
  const result = await new HighsTimetableOptimizer().solve({ slots, activities, candidates, weights }, { timeLimitMs: 5000 });
  assert.equal(result.status, "optimal");
  if (result.status !== "optimal") return;
  assert.equal(result.assignments.length, 1);
});

test("a teacher who stated no preferences pays no non-preferred penalty", async () => {
  // `if (!teacherPrefers) penalty += nonPreferredSlot` charged every slot of every teacher who had
  // set no `preferred` window at all — the common case — making "no preference stated" look like
  // "dislikes everything".
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "lecture_hall", 200)];
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "A", subjectId: 1, sessionType: "lecture", groupLabel: "", instructorIds: [7] }),
  ];
  const { candidates } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  // A midday slot with no stated preference, no Saturday and no late start must cost nothing.
  const middaySlot = slots.find((s) => s.dayOfWeek === 1 && s.startTime === "12:15");
  assert.ok(middaySlot, "fixture expects a 12:15 slot on the canonical spine");
  const middayCandidate = candidates.find((c) => c.slotId === middaySlot!.id);
  assert.ok(middayCandidate);
  assert.equal(middayCandidate!.penalty, 0, "no stated preference must not be charged as a miss");
});

test("a teacher's stated preference still steers placement", async () => {
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "lecture_hall", 200)];
  const activities: SolverActivity[] = [
    makeActivity({ occurrenceId: "A", subjectId: 1, sessionType: "lecture", groupLabel: "", instructorIds: [7] }),
  ];
  const { candidates } = generateCandidates({
    slots,
    activities,
    rooms,
    teacherAvailability: [
      { id: 1, assistantId: 7, dayOfWeek: 2, startTime: "09:00", endTime: "13:00", kind: "preferred", createdAt: new Date() },
    ] as never,
    roomAvailability: [],
    weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  const slotById = new Map(slots.map((s) => [s.id, s]));
  const inWindow = candidates.filter((c) => {
    const slot = slotById.get(c.slotId)!;
    return slot.dayOfWeek === 2 && slot.startTime >= "09:00" && slot.startTime < "13:00";
  });
  const outsideWindow = candidates.filter((c) => slotById.get(c.slotId)!.dayOfWeek === 3);
  assert.ok(inWindow.length > 0 && outsideWindow.length > 0);
  // Once a preference exists, missing it must cost more than hitting it.
  assert.ok(
    Math.min(...inWindow.map((c) => c.penalty)) < Math.min(...outsideWindow.map((c) => c.penalty)),
    "a preferred window must be cheaper than a slot outside it",
  );
});

test("expandWorkloadToRequirements: a merged session names one instructor per group but only one teaches", () => {
  // The official schedules print two names on a merged session ("2,3 → НТП-222", Небојша Гордић +
  // Мр Саша Тошић) even though one person runs the room — the second is recorded for ministry
  // reporting. Both must be persisted; only the first may occupy the slot.
  const requirements = expandWorkloadToRequirements({
    subjectId: 21,
    weeklyHours: { exercise_auditory: 2 },
    studentCount: 128,
    instructorIds: [11, 12, 13],
    studentGroupId: 700,
    exerciseGroupIds: [701, 702, 703, 704, 705, 706, 707, 708],
  });
  const exercises = requirements.filter((r) => r.sessionType === "exercise_auditory");
  assert.equal(exercises.length, 4, "8 groups of 16 pair up into 4 sessions");
  for (const session of exercises) {
    assert.equal(session.instructorIds.length, 2, "one name is recorded per merged group");
    assert.deepEqual(session.teachingInstructorIds, [session.instructorIds[0]], "only the first teaches");
    assert.equal(new Set(session.instructorIds).size, 2, "the same person is never counted twice");
  }
});

test("expandWorkloadToRequirements: room affinity reaches every generated occurrence", () => {
  const requirements = expandWorkloadToRequirements({
    subjectId: 24,
    weeklyHours: { lecture: 2, exercise_computer: 2 },
    studentCount: 32,
    instructorIds: [41, 42],
    preferredRoomIds: [7, 8],
  });

  assert.ok(requirements.length > 1);
  assert.ok(requirements.every((requirement) => requirement.preferredRoomIds?.join(",") === "7,8"));
});

test("expandWorkloadToRequirements: staffing rotates so one instructor is not named first every time", () => {
  const requirements = expandWorkloadToRequirements({
    subjectId: 22,
    weeklyHours: { exercise_auditory: 2 },
    studentCount: 128,
    instructorIds: [31, 32, 33, 34],
    studentGroupId: 800,
    exerciseGroupIds: [801, 802, 803, 804, 805, 806, 807, 808],
  });
  const teaching = requirements
    .filter((r) => r.sessionType === "exercise_auditory")
    .map((r) => r.teachingInstructorIds?.[0]);
  assert.equal(new Set(teaching).size > 1, true, "the teaching load is spread across the roster");
});

test("expandWorkloadToRequirements: fewer instructors than merged groups never repeats a name", () => {
  // A subject staffed by one person still merges groups; it just cannot name two people.
  const requirements = expandWorkloadToRequirements({
    subjectId: 23,
    weeklyHours: { exercise_auditory: 2 },
    studentCount: 128,
    instructorIds: [41],
    studentGroupId: 900,
    exerciseGroupIds: [901, 902, 903, 904, 905, 906, 907, 908],
  });
  for (const session of requirements.filter((r) => r.sessionType === "exercise_auditory")) {
    assert.deepEqual(session.instructorIds, [41], "the sole instructor is listed once, not twice");
    assert.deepEqual(session.teachingInstructorIds, [41]);
  }
});

test("a formally-named instructor stays free to teach elsewhere at the same time", async () => {
  // The whole point of the distinction: instructor 52 is named on the merged session for the
  // record, so scheduling their own lecture in that slot must remain legal.
  const slots = defaultSlots();
  const rooms = [makeRoom(1, "classroom"), makeRoom(2, "lecture_hall")];
  const activities: SolverActivity[] = [
    makeActivity({
      occurrenceId: "MERGED", subjectId: 1, sessionType: "exercise_auditory", groupLabel: "1,2",
      instructorIds: [51, 52], teachingInstructorIds: [51], studentGroupId: 10, coSeatedGroupIds: [10, 11],
    }),
    makeActivity({ occurrenceId: "OWN", subjectId: 2, sessionType: "lecture", groupLabel: "", instructorIds: [52], studentGroupId: 20 }),
  ];

  const { candidates } = generateCandidates({
    slots, activities, rooms, teacherAvailability: [], roomAvailability: [], weights: DEFAULT_OBJECTIVE_WEIGHTS,
  });
  const result = await new HighsTimetableOptimizer().solve(
    { slots, activities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS }, { timeLimitMs: 5000 });

  assert.equal(result.status, "optimal");
  if (result.status !== "optimal") return;
  assert.equal(result.assignments.length, 2, "both sessions are placed");
  const failures = validateSolverResult(activities, candidates, result.assignments, new Map());
  assert.deepEqual(failures, [], "sharing a slot with a formally-named instructor is not a conflict");
});
