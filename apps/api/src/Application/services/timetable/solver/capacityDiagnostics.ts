import type { RoomDto } from "../../../../Domain/dto/resourceBooking/ResourceBookingDto";
import type { TimetableSessionType } from "../../../../Domain/dto/timetable/TimetableDto";
import { COMPATIBLE_ROOM_TYPES, MAX_DAILY_SCHOOL_HOURS_PER_GROUP } from "./schedulingRules";
import type { SolverActivity, SolverDiagnostic } from "./TimetableOptimizer";

/**
 * Counting-argument checks that run BEFORE the MILP model is built. Each one compares total demand
 * against a hard weekly ceiling, so it can name the exact resource that is short and by how much.
 *
 * This exists because HiGHS reports plain `infeasible` with no explanation: an FM whose semester is
 * two school hours over the legal daily cap previously saw only "Raspored nije pronađen. Previše
 * ograničenja se sudara", with no way to discover which of the ~40 subjects to shorten. A pigeonhole
 * check is cheap (no solving) and produces the one number the FM actually needs to act on.
 *
 * These are *necessary* conditions only — passing them does not prove feasibility (packing may still
 * fail on interaction between constraints), which is why `unscheduledPenalty` in the model still
 * produces a partial schedule rather than relying on this catching everything.
 */

/** The set of groups an activity physically seats: its own group plus every DESCENDANT, never its ancestors. */
function seatedGroupIds(activity: SolverActivity): number[] {
  if (activity.studentGroupId == null) return [];
  const hierarchy = activity.groupHierarchyIds ?? [activity.studentGroupId];
  const ancestors = new Set(activity.ancestorGroupIds ?? [activity.studentGroupId]);
  const selfAndDescendants = hierarchy.filter((id) => id === activity.studentGroupId || !ancestors.has(id));
  const seated = selfAndDescendants.length > 0 ? selfAndDescendants : [activity.studentGroupId];
  // Groups sharing the room are seated by this activity too, so its hours count against their week.
  return [...new Set([...seated, ...(activity.coSeatedGroupIds ?? [])])];
}

export interface CapacityDiagnosticsInput {
  activities: SolverActivity[];
  rooms: RoomDto[];
  /** Teaching days available in the candidate grid (5 = Mon-Fri, 6 = with Saturday). */
  teachingDays: number;
}

/**
 * Weekly school-hour load per student group, against the `MAX_DAILY_SCHOOL_HOURS_PER_GROUP x days`
 * ceiling. This is the check that catches the most common real failure: a semester whose fond simply
 * does not fit into a legal student week.
 *
 * Charged with the same asymmetric set the solver's own daily-hours constraint uses (own group +
 * descendants), so a leaf group's total counts its own exercises plus every ancestor-level lecture
 * it sits in — exactly one student's week.
 */
function checkGroupWeeklyLoad(input: CapacityDiagnosticsInput): SolverDiagnostic[] {
  const weeklyHoursByGroup = new Map<number, number>();
  const occurrencesByGroup = new Map<number, string[]>();
  for (const activity of input.activities) {
    for (const groupId of seatedGroupIds(activity)) {
      weeklyHoursByGroup.set(groupId, (weeklyHoursByGroup.get(groupId) ?? 0) + activity.schoolHours);
      const list = occurrencesByGroup.get(groupId) ?? [];
      list.push(activity.occurrenceId);
      occurrencesByGroup.set(groupId, list);
    }
  }

  const weeklyCeiling = MAX_DAILY_SCHOOL_HOURS_PER_GROUP * input.teachingDays;
  const diagnostics: SolverDiagnostic[] = [];
  for (const [groupId, hours] of weeklyHoursByGroup) {
    if (hours <= weeklyCeiling) continue;
    const excess = hours - weeklyCeiling;
    diagnostics.push({
      code: "GROUP_WEEKLY_OVERLOAD",
      message: `Grupa ${groupId} ima ${hours} časova nedeljno, a najviše je dozvoljeno ${weeklyCeiling} (${MAX_DAILY_SCHOOL_HOURS_PER_GROUP} časova dnevno × ${input.teachingDays} dana). Višak je ${excess} časova.`,
      entityIds: occurrencesByGroup.get(groupId) ?? [],
      suggestions: [
        `Smanjite fond časova za ${excess} časova nedeljno`,
        input.teachingDays < 6
          ? "Uključite subotu kao nastavni dan"
          : "Rasporedite deo predmeta u drugi semestar",
        "Proverite da li neki predmet pripada drugom semestru",
      ],
    });
  }
  return diagnostics;
}

/**
 * Per-instructor weekly load. A teacher is a single resource, so their total teaching hours cannot
 * exceed the same weekly ceiling — an over-booked instructor makes the whole model infeasible with
 * no hint as to which person is the bottleneck.
 */
function checkInstructorWeeklyLoad(input: CapacityDiagnosticsInput): SolverDiagnostic[] {
  const hoursByInstructor = new Map<number, number>();
  const occurrencesByInstructor = new Map<number, string[]>();
  for (const activity of input.activities) {
    // Formally-named instructors on a merged session don't spend the hours, so charging them would
    // report a bottleneck that doesn't exist (see SolverActivity.teachingInstructorIds).
    for (const instructorId of activity.teachingInstructorIds ?? activity.instructorIds) {
      hoursByInstructor.set(instructorId, (hoursByInstructor.get(instructorId) ?? 0) + activity.schoolHours);
      const list = occurrencesByInstructor.get(instructorId) ?? [];
      list.push(activity.occurrenceId);
      occurrencesByInstructor.set(instructorId, list);
    }
  }

  const weeklyCeiling = MAX_DAILY_SCHOOL_HOURS_PER_GROUP * input.teachingDays;
  const diagnostics: SolverDiagnostic[] = [];
  for (const [instructorId, hours] of hoursByInstructor) {
    if (hours <= weeklyCeiling) continue;
    diagnostics.push({
      code: "INSTRUCTOR_WEEKLY_OVERLOAD",
      message: `Nastavnik (ID ${instructorId}) ima ${hours} časova nedeljno, više nego što staje u nastavnu nedelju (${weeklyCeiling} časova).`,
      entityIds: occurrencesByInstructor.get(instructorId) ?? [],
      suggestions: [
        "Rasporedite deo časova na drugog izvođača",
        "Smanjite broj grupa koje ovaj nastavnik pokriva",
      ],
    });
  }
  return diagnostics;
}

/**
 * Room-supply check per session type. Rooms of a compatible type are the scarce resource for
 * computer/lab exercises in particular: N lab groups each needing a weekly block cannot fit into
 * fewer lab-hours than they demand, no matter how the solver arranges them.
 *
 * Compares demanded school hours against `compatible rooms x daily cap x days`, which is the
 * theoretical maximum a room pool can absorb in a week.
 */
function checkRoomSupply(input: CapacityDiagnosticsInput): SolverDiagnostic[] {
  const activeRooms = input.rooms.filter((r) => r.isActive);
  const demandByType = new Map<TimetableSessionType, { hours: number; occurrenceIds: string[] }>();
  for (const activity of input.activities) {
    const entry = demandByType.get(activity.sessionType) ?? { hours: 0, occurrenceIds: [] };
    entry.hours += activity.schoolHours;
    entry.occurrenceIds.push(activity.occurrenceId);
    demandByType.set(activity.sessionType, entry);
  }

  const diagnostics: SolverDiagnostic[] = [];
  for (const [sessionType, demand] of demandByType) {
    const compatibleTypes = COMPATIBLE_ROOM_TYPES[sessionType] ?? [];
    const compatibleRooms = activeRooms.filter((r) => compatibleTypes.includes(r.roomType));

    if (compatibleRooms.length === 0) {
      diagnostics.push({
        code: "NO_COMPATIBLE_ROOM",
        message: `Za tip nastave "${sessionType}" ne postoji nijedna aktivna prostorija odgovarajućeg tipa (${compatibleTypes.join(", ")}).`,
        entityIds: demand.occurrenceIds,
        suggestions: [
          `Dodajte prostoriju tipa: ${compatibleTypes.join(" ili ")}`,
          "Proverite da li su postojeće prostorije označene kao aktivne",
        ],
      });
      continue;
    }

    const weeklySupply = compatibleRooms.length * MAX_DAILY_SCHOOL_HOURS_PER_GROUP * input.teachingDays;
    if (demand.hours > weeklySupply) {
      diagnostics.push({
        code: "ROOM_SUPPLY_SHORTAGE",
        message: `Nastava tipa "${sessionType}" traži ${demand.hours} časova nedeljno, a ${compatibleRooms.length} odgovarajućih prostorija može da primi najviše ${weeklySupply}.`,
        entityIds: demand.occurrenceIds,
        suggestions: [
          `Dodajte još prostorija tipa: ${compatibleTypes.join(" ili ")}`,
          "Smanjite broj grupa za ovaj tip nastave",
        ],
      });
    }
  }
  return diagnostics;
}

/**
 * Activities whose required capacity exceeds every compatible room. Distinct from
 * `NO_CANDIDATE_SLOT` (which reports the same symptom after candidate generation): naming the
 * largest available room lets the FM see immediately how far off they are.
 */
function checkCapacityFit(input: CapacityDiagnosticsInput): SolverDiagnostic[] {
  const activeRooms = input.rooms.filter((r) => r.isActive);
  const tooLargeBySubject = new Map<string, { occurrenceIds: string[]; needed: number; largest: number }>();

  for (const activity of input.activities) {
    if (activity.requiredCapacity == null) continue;
    const compatibleTypes = COMPATIBLE_ROOM_TYPES[activity.sessionType] ?? [];
    const compatibleRooms = activeRooms.filter((r) => compatibleTypes.includes(r.roomType));
    if (compatibleRooms.length === 0) continue; // already reported by checkRoomSupply

    const largest = Math.max(...compatibleRooms.map((r) => r.capacity ?? 0));
    // A null capacity means "unknown", which candidate generation treats as always-fitting.
    if (compatibleRooms.some((r) => r.capacity == null || r.capacity >= activity.requiredCapacity!)) continue;

    const key = `${activity.subjectId}:${activity.sessionType}`;
    const entry = tooLargeBySubject.get(key) ?? { occurrenceIds: [], needed: activity.requiredCapacity, largest };
    entry.occurrenceIds.push(activity.occurrenceId);
    entry.needed = Math.max(entry.needed, activity.requiredCapacity);
    tooLargeBySubject.set(key, entry);
  }

  return [...tooLargeBySubject.values()].map((entry) => ({
    code: "ROOM_CAPACITY_TOO_SMALL",
    message: `Termin zahteva prostoriju za ${entry.needed} studenata, a najveća odgovarajuća prima ${entry.largest}.`,
    entityIds: entry.occurrenceIds,
    suggestions: [
      "Podelite grupu na manje grupe",
      `Dodajte prostoriju kapaciteta bar ${entry.needed}`,
    ],
  }));
}

/**
 * Runs every counting check and returns all violations at once, so the FM fixes the whole set in one
 * pass instead of rediscovering the next bottleneck after each retry.
 */
export function runCapacityDiagnostics(input: CapacityDiagnosticsInput): SolverDiagnostic[] {
  return [
    ...checkGroupWeeklyLoad(input),
    ...checkInstructorWeeklyLoad(input),
    ...checkRoomSupply(input),
    ...checkCapacityFit(input),
  ];
}
