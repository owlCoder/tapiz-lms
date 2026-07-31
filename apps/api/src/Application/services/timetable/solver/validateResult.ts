import type { AssignmentCandidate, SolverActivity, SolverAssignment, SolverSlot } from "./TimetableOptimizer";

export interface ValidationFailure {
  code: string;
  message: string;
}

/**
 * Independent post-solve validator — re-checks every hard constraint against the solver's
 * returned assignment before the service ever persists it. A solver bug or numerical edge case
 * (e.g. a rounding artifact in the LP relaxation of a MIP) must never silently save a broken
 * schedule; this never trusts the solver's own `status: "optimal"` claim.
 */
export function validateSolverResult(
  activities: SolverActivity[],
  candidates: AssignmentCandidate[],
  assignments: SolverAssignment[],
  groupHierarchy: Map<number, number[]>,
  slots: SolverSlot[] = [],
  /**
   * Occurrences the solver deliberately left unscheduled (its slack variables). These are an
   * expected outcome of a partial solve, not a solver bug, so they must not be reported as
   * MISSING_ASSIGNMENT — the caller surfaces them to the FM as a shortfall list instead. Anything
   * missing that is NOT in here is still a genuine validation failure.
   */
  unscheduled: string[] = [],
): ValidationFailure[] {
  const failures: ValidationFailure[] = [];
  const candidateById = new Map(candidates.map((c) => [c.id, c]));
  const activityByOccurrence = new Map(activities.map((a) => [a.occurrenceId, a]));
  const intentionallyUnscheduled = new Set(unscheduled);

  // Every activity assigned exactly once, unless it was deliberately left out.
  const assignedOccurrences = new Set(assignments.map((a) => a.occurrenceId));
  for (const activity of activities) {
    if (!assignedOccurrences.has(activity.occurrenceId) && !intentionallyUnscheduled.has(activity.occurrenceId)) {
      failures.push({ code: "MISSING_ASSIGNMENT", message: `Aktivnost ${activity.occurrenceId} nije raspoređena.` });
    }
  }
  const seen = new Set<string>();
  for (const assignment of assignments) {
    if (seen.has(assignment.occurrenceId)) {
      failures.push({ code: "DUPLICATE_ASSIGNMENT", message: `Aktivnost ${assignment.occurrenceId} raspoređena više puta.` });
    }
    seen.add(assignment.occurrenceId);

    const candidate = candidateById.get(assignment.candidateId);
    if (!candidate) {
      failures.push({ code: "UNKNOWN_CANDIDATE", message: `Rezultat solvera referiše nepostojećeg kandidata ${assignment.candidateId}.` });
    }
  }

  // Locked entries must land exactly where they were fixed.
  for (const activity of activities) {
    if (!activity.locked) continue;
    const assignment = assignments.find((a) => a.occurrenceId === activity.occurrenceId);
    if (assignment && (assignment.roomId !== activity.locked.roomId || assignment.slotId !== activity.locked.slotId)) {
      failures.push({ code: "LOCKED_ENTRY_MOVED", message: `Zaključan termin ${activity.occurrenceId} je pomeren.` });
    }
  }

  // Room / instructor / group exclusivity, compared on real wall-clock overlap rather than on
  // slotId equality: candidate slots deliberately overlap (a 105-minute block may start at 11:30,
  // 12:15, 13:00 …), so two assignments with different slotIds can still be the same actual time.
  // When `slots` is not supplied, fall back to slotId identity so older callers keep their old
  // (weaker) check instead of silently validating nothing.
  const slotById = new Map(slots.map((s) => [s.id, s]));
  const toMinutes = (time: string): number => {
    const [h, m] = time.split(":").map(Number);
    return h * 60 + m;
  };
  const conflictsInTime = (a: SolverAssignment, b: SolverAssignment): boolean => {
    const slotA = slotById.get(a.slotId);
    const slotB = slotById.get(b.slotId);
    if (!slotA || !slotB) return a.slotId === b.slotId;
    if (slotA.dayOfWeek !== slotB.dayOfWeek) return false;
    return toMinutes(slotA.startTime) < toMinutes(slotB.endTime) && toMinutes(slotA.endTime) > toMinutes(slotB.startTime);
  };

  const describe = (a: SolverAssignment): string => {
    const slot = slotById.get(a.slotId);
    return slot ? `danom ${slot.dayOfWeek} ${slot.startTime}-${slot.endTime}` : `slotu ${a.slotId}`;
  };

  for (let i = 0; i < assignments.length; i++) {
    for (let j = i + 1; j < assignments.length; j++) {
      const a = assignments[i];
      const b = assignments[j];
      if (!conflictsInTime(a, b)) continue;

      if (a.roomId != null && a.roomId === b.roomId) {
        failures.push({ code: "ROOM_CONFLICT", message: `Sala ${a.roomId} dvostruko zauzeta (${describe(a)} i ${describe(b)}).` });
      }

      const activityA = activityByOccurrence.get(a.occurrenceId);
      const activityB = activityByOccurrence.get(b.occurrenceId);
      if (!activityA || !activityB) continue;

      // Only instructors physically present can clash — a merged session's formally-named extras
      // are recorded for reporting, not occupied (see SolverActivity.teachingInstructorIds).
      const teachingA = activityA.teachingInstructorIds ?? activityA.instructorIds;
      const teachingB = activityB.teachingInstructorIds ?? activityB.instructorIds;
      for (const instructorId of teachingA) {
        if (teachingB.includes(instructorId)) {
          failures.push({ code: "INSTRUCTOR_CONFLICT", message: `Nastavnik ${instructorId} dvostruko zauzet (${describe(a)} i ${describe(b)}).` });
        }
      }

      // Two groups clash only when one contains the other (ancestor/descendant) — i.e. some student
      // sits in both sessions. Sibling groups appear in each other's `groupHierarchy` entries only
      // through a shared ancestor; they meet in parallel and must NOT be reported as a conflict.
      // Co-seated peers are compared too: a session held for "7,8,9" must clash with anything
      // scheduled for group 8, even though 8 is not activityA's own `studentGroupId`.
      if (activityA.studentGroupId != null && activityB.studentGroupId != null) {
        const seatedA = [activityA.studentGroupId, ...(activityA.coSeatedGroupIds ?? [])];
        const seatedB = [activityB.studentGroupId, ...(activityB.coSeatedGroupIds ?? [])];
        const clash = seatedA.flatMap((groupA) => {
          const relatedToA = groupHierarchy.get(groupA) ?? [groupA];
          return seatedB
            .filter((groupB) => {
              const relatedToB = groupHierarchy.get(groupB) ?? [groupB];
              return groupA === groupB || relatedToA.includes(groupB) || relatedToB.includes(groupA);
            })
            .map((groupB) => [groupA, groupB] as const);
        })[0];
        if (clash) {
          failures.push({ code: "GROUP_CONFLICT", message: `Grupa ${clash[0]} i grupa ${clash[1]} se preklapaju (${describe(a)} i ${describe(b)}).` });
        }
      }
    }
  }

  return failures;
}
