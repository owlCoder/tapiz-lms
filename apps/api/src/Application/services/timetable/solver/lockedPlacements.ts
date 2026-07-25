import type { TimetableEntryDto } from "../../../../Domain/dto/timetable/TimetableDto";
import type { SolverActivity, SolverSlot } from "./TimetableOptimizer";

/**
 * Normalizes Postgres `time` values to `HH:MM`. `timetable_entries.startTime`/`endTime` come back
 * as `HH:MM:SS`, while generated slots use `HH:MM` — comparing the two forms directly would make
 * every locked entry look like a different time than the slot it was generated from.
 */
function toHHMM(time: string): string {
  const [h = "00", m = "00"] = time.split(":");
  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
}

export interface LockedPlacement {
  roomId: number | null;
  slotId: string;
  /** Carried through so the regenerated entry keeps who pinned it and when. */
  lockedByUserId: number | null;
  lockedAt: Date | null;
}

export interface LockedPlacementResult {
  /** Activities with `locked` populated for every occurrence that had a locked entry. */
  activities: SolverActivity[];
  /** `slots` plus one synthetic slot per locked placement that didn't already exist in the grid. */
  slots: SolverSlot[];
  /** Lock metadata by occurrenceId, for carrying `lockedByUserId`/`lockedAt` onto the new rows. */
  lockedByOccurrence: Map<string, LockedPlacement>;
  /**
   * Locked entries that could not be applied. `reason` distinguishes a lock whose occurrence no
   * longer exists (requirements changed) from one that predates occurrence keys, so the caller can
   * tell the FM which of their pins were dropped and why.
   */
  unappliedLocks: { entryId: number; occurrenceKey: string; reason: "no-matching-activity" | "no-occurrence-key" | "duplicate" }[];
}

/**
 * Re-imposes an existing version's locked entries onto a fresh generation.
 *
 * Matching is on the persisted `occurrenceKey`. It is deliberately NOT re-derived from
 * subject/sessionType/groupLabel: `groupLabel` is free text the FM can edit (and holds notations
 * like "Opredeljeni" that carry no group index at all), so a derived key rebinds a lock to the
 * wrong group after a relabel and silently falls back to group 1 for anything non-numeric.
 *
 * A locked placement frequently does *not* exist in the canonical candidate grid — the FM may have
 * hand-edited the entry to an off-grid time (`updateEntry` accepts any `HH:MM`), and the grid only
 * carries block lengths derived from the current requirements. So each locked placement contributes
 * its own synthetic slot keyed by its real wall-clock time, which `validateSolverResult`'s overlap
 * checks then treat like any other slot: a lock that collides with another assignment is still
 * caught.
 */
export function applyLockedPlacements(
  activities: SolverActivity[],
  slots: SolverSlot[],
  lockedEntries: TimetableEntryDto[],
): LockedPlacementResult {
  if (lockedEntries.length === 0) {
    return { activities, slots, lockedByOccurrence: new Map(), unappliedLocks: [] };
  }

  const activityByOccurrence = new Map(activities.map((a) => [a.occurrenceId, a]));
  const slotById = new Map(slots.map((s) => [s.id, s]));
  const extraSlots: SolverSlot[] = [];
  const unappliedLocks: LockedPlacementResult["unappliedLocks"] = [];
  const lockedByOccurrence = new Map<string, LockedPlacement>();

  for (const entry of lockedEntries) {
    const occurrenceKey = entry.occurrenceKey;
    // Entries created by hand, or generated before occurrence keys existed, carry no key. Their
    // lock cannot be placed on a specific occurrence, so report it instead of guessing.
    if (occurrenceKey === "") {
      unappliedLocks.push({ entryId: entry.id, occurrenceKey, reason: "no-occurrence-key" });
      continue;
    }
    if (!activityByOccurrence.has(occurrenceKey)) {
      unappliedLocks.push({ entryId: entry.id, occurrenceKey, reason: "no-matching-activity" });
      continue;
    }
    // Two locked entries for one occurrence is contradictory; the first wins and the rest are
    // reported rather than silently overwriting each other.
    if (lockedByOccurrence.has(occurrenceKey)) {
      unappliedLocks.push({ entryId: entry.id, occurrenceKey, reason: "duplicate" });
      continue;
    }

    const startTime = toHHMM(entry.startTime);
    const endTime = toHHMM(entry.endTime);
    const slotId = `locked-d${entry.dayOfWeek}-${startTime}-${endTime}`;
    if (!slotById.has(slotId)) {
      const slot: SolverSlot = { id: slotId, dayOfWeek: entry.dayOfWeek, startTime, endTime };
      slotById.set(slotId, slot);
      extraSlots.push(slot);
    }
    lockedByOccurrence.set(occurrenceKey, {
      roomId: entry.roomId,
      slotId,
      lockedByUserId: entry.lockedByUserId,
      lockedAt: entry.lockedAt,
    });
  }

  const nextActivities = activities.map((activity) => {
    const locked = lockedByOccurrence.get(activity.occurrenceId);
    return locked ? { ...activity, locked: { roomId: locked.roomId, slotId: locked.slotId } } : activity;
  });

  return {
    activities: nextActivities,
    slots: extraSlots.length > 0 ? [...slots, ...extraSlots] : slots,
    lockedByOccurrence,
    unappliedLocks,
  };
}
