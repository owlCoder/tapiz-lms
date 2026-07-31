import type { TimetableEntryDto } from "@tapizlabs/sdk/timetable";

/**
 * Client-side conflict detection over a version's entries.
 *
 * The solver guarantees a clean schedule at generate time, but every hand edit afterwards
 * (`createEntry`/`updateEntry`, an approved change request) can reintroduce a clash. The API checks
 * a single entry against its neighbours on write; nothing recomputes the whole version, so a draft
 * can drift into an inconsistent state that is only visible by reading every row.
 *
 * Running it in the browser is deliberate: the entry list is already loaded for the table, the
 * comparison is O(n²) over a few hundred rows (sub-millisecond), and it re-runs instantly on every
 * edit without a round trip. This is the part of the work that genuinely belongs on the client.
 */

export type TimetableConflictKind = "room" | "instructor" | "group";

export interface TimetableConflict {
  kind: TimetableConflictKind;
  /** The two entries that clash, lowest id first so a pair is reported once. */
  entryIds: [number, number];
  /** The shared resource: room id, assistant id, or student group id. */
  resourceId: number;
}

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Two entries collide only if they share a day, overlap in wall-clock time, AND can occur in the
 * same week. `parityWeek` matters: "svake druge nedelje" entries with opposite parity alternate and
 * never actually meet, which is why a naive time-overlap check over-reports on real schedules.
 */
function occursTogether(a: TimetableEntryDto, b: TimetableEntryDto): boolean {
  if (a.dayOfWeek !== b.dayOfWeek) return false;
  if (a.parityWeek !== "all" && b.parityWeek !== "all" && a.parityWeek !== b.parityWeek) return false;
  return toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(a.endTime) > toMinutes(b.startTime);
}

export function findTimetableConflicts(entries: TimetableEntryDto[]): TimetableConflict[] {
  const conflicts: TimetableConflict[] = [];

  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i];
      const b = entries[j];
      if (!occursTogether(a, b)) continue;
      const pair: [number, number] = a.id < b.id ? [a.id, b.id] : [b.id, a.id];

      if (a.roomId != null && a.roomId === b.roomId) {
        conflicts.push({ kind: "room", entryIds: pair, resourceId: a.roomId });
      }
      for (const instructorId of a.instructorIds) {
        if (b.instructorIds.includes(instructorId)) {
          conflicts.push({ kind: "instructor", entryIds: pair, resourceId: instructorId });
        }
      }
      // Only an exact group match is reported. Parent/child overlap is a real conflict too, but the
      // hierarchy is not part of the entry payload, so claiming one here would risk false positives
      // on sibling groups that legitimately run in parallel.
      if (a.studentGroupId != null && a.studentGroupId === b.studentGroupId) {
        conflicts.push({ kind: "group", entryIds: pair, resourceId: a.studentGroupId });
      }
    }
  }

  return conflicts;
}

/** Entry ids involved in at least one conflict — drives per-row/per-block highlighting. */
export function conflictedEntryIds(conflicts: TimetableConflict[]): Set<number> {
  const ids = new Set<number>();
  for (const conflict of conflicts) {
    ids.add(conflict.entryIds[0]);
    ids.add(conflict.entryIds[1]);
  }
  return ids;
}
