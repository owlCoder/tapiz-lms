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

/**
 * The occurrence key a persisted entry belongs to. Must stay in sync with how `generateVersion`
 * builds `occurrenceId` (`${subjectId}-${sessionType}-${groupIndex}`); `groupLabel` is the 1-based
 * label the generator wrote for multi-group requirements ("" for single-group ones).
 */
function occurrenceIdForEntry(entry: TimetableEntryDto): string {
  const groupIndex = entry.groupLabel === "" ? 0 : Number(entry.groupLabel) - 1;
  return `${entry.subjectId}-${entry.sessionType}-${Number.isFinite(groupIndex) && groupIndex >= 0 ? groupIndex : 0}`;
}

export interface LockedPlacementResult {
  /** Activities with `locked` populated for every occurrence that had a locked entry. */
  activities: SolverActivity[];
  /** `slots` plus one synthetic slot per locked placement that didn't already exist in the grid. */
  slots: SolverSlot[];
  /**
   * Locked entries that matched no activity in this generation request — the requirements changed
   * since the lock was placed, so the lock cannot be honored. Reported rather than silently dropped.
   */
  orphanedOccurrenceIds: string[];
}

/**
 * Re-imposes an existing version's locked entries onto a fresh generation.
 *
 * A locked entry pins an exact (day, start, end, room). That placement frequently does *not* exist
 * in the canonical candidate grid — the FM may have hand-edited the entry to an off-grid time
 * (`updateEntry` accepts any `HH:MM`), and the grid only carries block lengths derived from the
 * current requirements. So each locked placement contributes its own synthetic slot, keyed by its
 * real wall-clock time, which `validateSolverResult`'s overlap checks then treat like any other
 * slot: a lock that collides with another assignment is still caught.
 */
export function applyLockedPlacements(
  activities: SolverActivity[],
  slots: SolverSlot[],
  lockedEntries: TimetableEntryDto[],
): LockedPlacementResult {
  if (lockedEntries.length === 0) {
    return { activities, slots, orphanedOccurrenceIds: [] };
  }

  const activityByOccurrence = new Map(activities.map((a) => [a.occurrenceId, a]));
  const slotById = new Map(slots.map((s) => [s.id, s]));
  const extraSlots: SolverSlot[] = [];
  const orphanedOccurrenceIds: string[] = [];
  const lockedByOccurrence = new Map<string, { roomId: number | null; slotId: string }>();

  for (const entry of lockedEntries) {
    const occurrenceId = occurrenceIdForEntry(entry);
    if (!activityByOccurrence.has(occurrenceId)) {
      orphanedOccurrenceIds.push(occurrenceId);
      continue;
    }
    // Two locked entries for one occurrence is contradictory; the first wins and the rest are
    // reported as orphans rather than silently overwriting each other.
    if (lockedByOccurrence.has(occurrenceId)) {
      orphanedOccurrenceIds.push(occurrenceId);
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
    lockedByOccurrence.set(occurrenceId, { roomId: entry.roomId, slotId });
  }

  const nextActivities = activities.map((activity) => {
    const locked = lockedByOccurrence.get(activity.occurrenceId);
    return locked ? { ...activity, locked } : activity;
  });

  return {
    activities: nextActivities,
    slots: extraSlots.length > 0 ? [...slots, ...extraSlots] : slots,
    orphanedOccurrenceIds,
  };
}
