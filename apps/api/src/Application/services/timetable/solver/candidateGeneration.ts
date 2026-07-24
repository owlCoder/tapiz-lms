import type { RoomDto, RoomType } from "../../../../Domain/dto/resourceBooking/ResourceBookingDto";
import type { RoomAvailabilityDto, TeacherAvailabilityDto, TimetableSessionType } from "../../../../Domain/dto/timetable/TimetableDto";
import type { AssignmentCandidate, SolverActivity, SolverSlot, TimetableObjectiveWeights } from "./TimetableOptimizer";

/** Room types considered compatible with each `sessionType` (mirrors the pre-MILP greedy generator's table). */
const COMPATIBLE_ROOM_TYPES: Record<string, RoomType[]> = {
  lecture: ["lecture_hall", "classroom"],
  exercise_computer: ["lab"],
  exercise_auditory: ["classroom", "lecture_hall"],
  other: ["classroom", "lecture_hall", "lab", "office", "defense_hall"],
};

function roomTypeMatches(sessionType: TimetableSessionType, roomType: RoomType): boolean {
  return (COMPATIBLE_ROOM_TYPES[sessionType] ?? []).includes(roomType);
}

/** One school hour ("čas") is 45 minutes. */
const SCHOOL_HOUR_MINUTES = 45;
/** Break inserted between consecutive school hours of the same block — Pravilnik Član 4, tačka 4. */
const BREAK_MINUTES = 15;
/** Last minute of the teaching day — the official schedules never run past 22:00. */
const DAY_END_MINUTES = 22 * 60;

/**
 * Canonical block start times — the hourly "spine" the official FTN schedules are built on
 * (07:00, then 08:15, 09:15, 10:15 … 19:15, each an hour apart so a 45-minute hour plus its
 * 15-minute break lands on the next one).
 *
 * Deliberately coarser than the full set of ~46 distinct starts observed in the PDFs. A uniform
 * 15-minute lattice reproduces every published start but yields ~76k candidate variables for a
 * realistic semester (10s+ solves, past the 8s budget in `TIMETABLE_SOLVER_TIME_LIMIT_MS`), and
 * the extra starts buy no scheduling freedom: what matters is how many *non-overlapping* blocks
 * fit in a day, and this spine already gives the maximum (7 two-hour blocks, 5 three-hour blocks).
 * The near-duplicate starts only add near-identical placements for the solver to churn through.
 */
const CANONICAL_START_TIMES = [
  "07:00",
  "08:15", "09:15", "10:15", "11:15",
  "12:15", "13:15", "14:15", "15:15",
  "16:15", "17:15", "18:15", "19:15",
];

/**
 * Real duration of a block of `schoolHours` consecutive school hours: hours x 45min, with a
 * 15-minute break between each pair (Član 4.4). This reproduces the durations actually seen in
 * FTN's published schedules — 1h=45min (07:00-07:45), 2h=105min (13:15-15:00), 3h=165min
 * (08:15-11:00), 4h=225min (15:15-19:00) — rather than a flat 90-minute block for everything.
 */
export function schoolHoursToMinutes(schoolHours: number): number {
  const hours = Math.max(1, Math.floor(schoolHours));
  return hours * SCHOOL_HOUR_MINUTES + (hours - 1) * BREAK_MINUTES;
}

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Weekly recurring candidate slots, Mon-Fri (+ optional Sat), 07:00-22:00. One family of slots is
 * generated per distinct block length in `schoolHoursVariants`, because a 1-hour exercise and a
 * 3-hour lecture cannot share a single fixed lattice — each activity later picks only the slots
 * whose duration matches its own fond (see `generateCandidates`).
 */
export function buildCandidateSlots(includeSaturday: boolean, schoolHoursVariants: number[] = [2]): SolverSlot[] {
  const slots: SolverSlot[] = [];
  const lastDay = includeSaturday ? 6 : 5;
  const distinctHours = [...new Set(schoolHoursVariants.map((h) => Math.max(1, Math.floor(h))))].sort((a, b) => a - b);
  for (let day = 1; day <= lastDay; day++) {
    for (const hours of distinctHours) {
      const duration = schoolHoursToMinutes(hours);
      for (const startTime of CANONICAL_START_TIMES) {
        const start = timeToMinutes(startTime);
        if (start + duration > DAY_END_MINUTES) continue;
        slots.push({
          id: `d${day}-h${hours}-${startTime}`,
          dayOfWeek: day,
          startTime,
          endTime: minutesToTime(start + duration),
        });
      }
    }
  }
  return slots;
}

function timeOverlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && aEnd > bStart;
}

function slotBlockedByAvailability(
  slot: SolverSlot,
  windows: { dayOfWeek: number; startTime: string; endTime: string }[],
): boolean {
  return windows.some((w) => w.dayOfWeek === slot.dayOfWeek && timeOverlaps(slot.startTime, slot.endTime, w.startTime, w.endTime));
}

export interface CandidateGenerationInput {
  slots: SolverSlot[];
  activities: SolverActivity[];
  rooms: RoomDto[];
  teacherAvailability: TeacherAvailabilityDto[];
  roomAvailability: RoomAvailabilityDto[];
  weights: TimetableObjectiveWeights;
  /** Overrides `MAX_ROOMS_PER_ACTIVITY` (tests use a larger value to exercise room-choice logic). */
  maxRoomsPerActivity?: number;
}

/**
 * Cap on how many interchangeable rooms one activity may consider. Rooms that pass the same
 * type/capacity filter are symmetric from the model's perspective — offering all of them multiplies
 * the variable count without improving the schedule, since the solver only needs *enough* distinct
 * rooms to resolve same-slot collisions. Keeping the tightest-fitting few holds a realistic
 * 60-activity semester near the benchmarked model size instead of ~50k variables (~10s solve).
 */
const MAX_ROOMS_PER_ACTIVITY = 4;

export interface CandidateGenerationResult {
  candidates: AssignmentCandidate[];
  /** occurrenceIds with zero surviving candidates — feeds diagnostics before ever building the MILP model. */
  unplaceable: string[];
}

/**
 * Pre-solve pruning: for each activity occurrence, walk (slot x room) and keep only combinations
 * that pass capacity/room-type/teacher-availability/room-availability checks. Locked occurrences
 * get exactly one candidate (their fixed placement) so the MILP model can't move them. Keeping
 * the candidate set small is what makes the model solvable in milliseconds instead of minutes —
 * see the module-level smoke test that validated ~150ms for a 7000-variable model.
 */
export function generateCandidates(input: CandidateGenerationInput): CandidateGenerationResult {
  const activeRooms = input.rooms.filter((r) => r.isActive);
  const teacherWindowsByAssistant = new Map<number, TeacherAvailabilityDto[]>();
  for (const w of input.teacherAvailability) {
    const list = teacherWindowsByAssistant.get(w.assistantId) ?? [];
    list.push(w);
    teacherWindowsByAssistant.set(w.assistantId, list);
  }
  const roomWindowsByRoom = new Map<number, RoomAvailabilityDto[]>();
  for (const w of input.roomAvailability) {
    const list = roomWindowsByRoom.get(w.roomId) ?? [];
    list.push(w);
    roomWindowsByRoom.set(w.roomId, list);
  }

  const candidates: AssignmentCandidate[] = [];
  const unplaceable: string[] = [];

  for (const activity of input.activities) {
    if (activity.locked) {
      candidates.push({
        id: `${activity.occurrenceId}::locked`,
        occurrenceId: activity.occurrenceId,
        roomId: activity.locked.roomId,
        slotId: activity.locked.slotId,
        penalty: 0,
      });
      continue;
    }

    // Tightest-fitting rooms first, so a 16-student exercise doesn't consume a 200-seat amphitheatre
    // that a lecture will need; then cap the list (see MAX_ROOMS_PER_ACTIVITY).
    const candidateRooms = activeRooms
      .filter((r) =>
        roomTypeMatches(activity.sessionType, r.roomType) &&
        (activity.requiredCapacity == null || r.capacity == null || r.capacity >= activity.requiredCapacity))
      .sort((a, b) => (a.capacity ?? Number.MAX_SAFE_INTEGER) - (b.capacity ?? Number.MAX_SAFE_INTEGER))
      .slice(0, input.maxRoomsPerActivity ?? MAX_ROOMS_PER_ACTIVITY);

    // Only slots whose length equals this activity's own block length are eligible — a 2-hour
    // lecture must not be placed into a 1- or 3-hour slot.
    const requiredDuration = schoolHoursToMinutes(activity.schoolHours);
    const durationMatchedSlots = input.slots.filter(
      (slot) => timeToMinutes(slot.endTime) - timeToMinutes(slot.startTime) === requiredDuration,
    );

    let placedAny = false;
    for (const slot of durationMatchedSlots) {
      const teacherBlocked = activity.instructorIds.some((id) => {
        const windows = teacherWindowsByAssistant.get(id) ?? [];
        return slotBlockedByAvailability(slot, windows.filter((w) => w.kind === "unavailable"));
      });
      if (teacherBlocked) continue;

      const teacherPrefersAvoid = activity.instructorIds.some((id) => {
        const windows = teacherWindowsByAssistant.get(id) ?? [];
        return slotBlockedByAvailability(slot, windows.filter((w) => w.kind === "avoid"));
      });
      const teacherPrefers = activity.instructorIds.some((id) => {
        const windows = teacherWindowsByAssistant.get(id) ?? [];
        return slotBlockedByAvailability(slot, windows.filter((w) => w.kind === "preferred"));
      });

      for (const room of candidateRooms) {
        const roomWindows = roomWindowsByRoom.get(room.id) ?? [];
        if (slotBlockedByAvailability(slot, roomWindows)) continue;

        let penalty = 0;
        if (!teacherPrefers) penalty += input.weights.nonPreferredSlot;
        if (teacherPrefersAvoid) penalty += input.weights.nonPreferredSlot;
        if (slot.dayOfWeek === 6) penalty += input.weights.saturday;
        const [hour] = slot.startTime.split(":").map(Number);
        if (hour >= 18) penalty += input.weights.lateSlot;

        candidates.push({
          id: `${activity.occurrenceId}::${slot.id}::${room.id}`,
          occurrenceId: activity.occurrenceId,
          roomId: room.id,
          slotId: slot.id,
          penalty,
        });
        placedAny = true;
      }
    }
    if (!placedAny) unplaceable.push(activity.occurrenceId);
  }

  return { candidates, unplaceable };
}
