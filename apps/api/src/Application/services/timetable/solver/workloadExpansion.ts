import type { TimetableSessionType } from "../../../../Domain/dto/timetable/TimetableDto";
import type { GenerateRequirement } from "../../../../Domain/services/timetable/ITimetableService";
import { effectiveGroupSize, type ProgramGroupSizes } from "./schedulingRules";

// `MAX_GROUP_SIZE` is also mirrored by `timetableSchemas.ts`'s `worstCaseGroupsFor` (which bounds a
// workload as 1 lecture + ceil(n/32) + ceil(n/16) from these same caps) and by
// `GenerateVersionForm.tsx`'s client-side preview copy.

export interface SubjectWorkload {
  subjectId: number;
  /** Hours/week per session type — subject's `weeklyHours` field, e.g. { lecture: 2, exercise_auditory: 2 }. */
  weeklyHours: Record<string, number>;
  /** Total enrolled student count for this subject — drives auto-computed exercise group count. */
  studentCount: number;
  instructorIds: number[];
  /**
   * The whole cohort that attends lectures together ("SVI") — typically the parent group of a
   * year/semester.
   */
  studentGroupId?: number;
  /**
   * Child groups the cohort splits into for exercises, in order. Exercise occurrences are assigned
   * one of these each, round-robin, instead of all inheriting `studentGroupId`.
   *
   * Without this every exercise group was charged to the parent, so a 5-subject semester billed the
   * parent 77 school hours/week against a 40-hour ceiling and was (correctly, given that input)
   * rejected as infeasible. FTN's own schedules show the intended shape: lectures are "SVI", while
   * exercises carry distinct group numbers ("3,4", "1", "10") that meet in parallel.
   */
  exerciseGroupIds?: number[];
  /**
   * Study-program group sizes, clamped to the Pravilnik ceiling by `effectiveGroupSize`. Omitted
   * means "use the legal maximum" — which for a 150-student year produces 5 groups of 30 where the
   * program really runs 9 groups of ~17.
   */
  groupSizes?: ProgramGroupSizes;
  /**
   * How many child groups share one auditorne session, when the department merges by its own
   * convention instead of by seat arithmetic. Omit to derive it from group size and the 32-student
   * cap.
   */
  auditoryGroupsPerSession?: number;
  /** Soft room affinity copied to every generated lecture/exercise occurrence. */
  preferredRoomIds?: number[];
}

/**
 * How many child groups share a single session of `sessionType`.
 *
 * Računarske/laboratorijske vežbe are one-group-per-room by nature (a seat is a workstation), so
 * this is always 1 for them. Auditorne vežbe seat as many whole groups as fit under the 32-student
 * cap: 10-student groups batch 3 at a time ("7,8,9 → 108"), 16-student groups batch 2 ("3,4"), and
 * 17-student groups cannot pair at all — every one of those shapes appears in FTN's schedules, so
 * the batch size follows from the group size rather than being fixed.
 *
 * `auditoryGroupsPerSession` overrides the arithmetic when a department merges by its own
 * convention rather than by seat count.
 */
function mergedGroupsPerSession(
  sessionType: TimetableSessionType,
  perGroupStudents: number,
  overrides?: ProgramGroupSizes,
  auditoryGroupsPerSession?: number,
): number {
  if (sessionType !== "exercise_auditory") return 1;
  if (auditoryGroupsPerSession != null && auditoryGroupsPerSession > 0) {
    return Math.floor(auditoryGroupsPerSession);
  }
  const seatCap = effectiveGroupSize(sessionType, overrides) ?? perGroupStudents;
  if (perGroupStudents <= 0) return 1;
  return Math.max(1, Math.floor(seatCap / perGroupStudents));
}

/**
 * Picks `count` distinct instructors for one merged session, starting at `cursor` and wrapping.
 *
 * A merged session must formally name one instructor per merged group even though a single person
 * runs the room ("2,3 → НТП-222" with two names in the official schedules). When the subject has
 * fewer instructors than merged groups, the list is as long as the roster allows rather than
 * repeating a name — the same person cannot be counted twice for the same session.
 */
function namedInstructors(instructorIds: number[], count: number, cursor: number): number[] {
  if (instructorIds.length === 0) return [];
  const take = Math.min(count, instructorIds.length);
  const picked: number[] = [];
  for (let i = 0; i < take; i++) {
    picked.push(instructorIds[(cursor + i) % instructorIds.length]);
  }
  return picked;
}

/**
 * Expands one subject's weekly fond ("fond časova", e.g. 2+2+0) into the `GenerateRequirement[]`
 * shape the MILP generator already consumes — one requirement per session type present in
 * `weeklyHours` with a >0 value, with `groupCount` auto-computed from `studentCount` for
 * exercise types (lectures always collapse to a single group of "SVI").
 */
export function expandWorkloadToRequirements(workload: SubjectWorkload): GenerateRequirement[] {
  const requirements: GenerateRequirement[] = [];
  for (const [sessionType, hours] of Object.entries(workload.weeklyHours)) {
    if (!hours || hours <= 0) continue;
    const maxGroupSize = effectiveGroupSize(sessionType as TimetableSessionType, workload.groupSizes);
    const isSplit = maxGroupSize != null;
    // An explicit `exerciseGroupIds` list is the program's own division of the cohort (FTN numbers
    // them 1..9), so it wins over anything derived from headcount — otherwise a program that
    // declared 9 groups would silently get the 5 the student/cap arithmetic implies.
    const derivedGroupCount = isSplit && workload.studentCount > 0
      ? Math.max(1, Math.ceil(workload.studentCount / maxGroupSize))
      : 1;
    const declaredGroupCount = workload.exerciseGroupIds?.length ?? 0;
    const groupCount = isSplit && declaredGroupCount > 0 ? declaredGroupCount : derivedGroupCount;

    // The fond's hour count is the block length, not just a "this session type exists" flag —
    // a 3-hour lecture must be scheduled as one 165-minute block, not a generic 90-minute one.
    const base = {
      subjectId: workload.subjectId,
      sessionType: sessionType as TimetableSessionType,
      schoolHours: hours,
      instructorIds: workload.instructorIds,
      expectedStudents: workload.studentCount > 0 ? Math.ceil(workload.studentCount / groupCount) : undefined,
      preferredRoomIds: workload.preferredRoomIds,
    };

    // Lectures are held for the whole cohort at once (Član 4.9/4.10, "SVI") — one requirement bound
    // to the parent group.
    if (!isSplit) {
      requirements.push({ ...base, groupCount: 1, studentGroupId: workload.studentGroupId });
      continue;
    }

    // Exercises split into parallel cohorts. Each gets its OWN child group, so a student's weekly
    // load is "all lectures + my own exercises" rather than every group's exercises piled onto the
    // parent. Falls back to the parent group when the caller supplied no child groups, which keeps
    // the previous behavior for callers that never modelled a hierarchy.
    const exerciseGroups = workload.exerciseGroupIds ?? [];
    if (exerciseGroups.length === 0) {
      for (let g = 0; g < groupCount; g++) {
        requirements.push({ ...base, groupCount: 1, studentGroupId: workload.studentGroupId });
      }
      continue;
    }

    // Several groups may sit in ONE room for auditorne vežbe — FTN's schedules show "7,8,9" in room
    // 108 and "3,4" in НТП-316, then those same groups splitting one-per-lab for računarske vežbe.
    // Modelling the merged case as N parallel occurrences would demand N rooms and N instructor
    // slots for what is physically a single session, so consecutive groups are batched into one
    // occurrence whose seat demand is the sum of its members.
    const perGroupStudents = Math.ceil(workload.studentCount / Math.max(1, exerciseGroups.length));
    const groupsPerSession = mergedGroupsPerSession(
      sessionType as TimetableSessionType, perGroupStudents, workload.groupSizes, workload.auditoryGroupsPerSession);
    // Each merged session is staffed round-robin from the subject's instructor list, so consecutive
    // sessions don't all name the same person first.
    let staffCursor = 0;
    for (let g = 0; g < exerciseGroups.length; g += groupsPerSession) {
      const merged = exerciseGroups.slice(g, g + groupsPerSession);
      // One instructor is formally recorded per merged group (a ministry reporting requirement),
      // but only the first actually runs the room — see `teachingInstructorIds`. With too few
      // instructors on the subject the list simply repeats fewer names; it never invents any.
      const named = namedInstructors(workload.instructorIds, merged.length, staffCursor);
      staffCursor += merged.length;
      requirements.push({
        ...base,
        groupCount: 1,
        studentGroupId: merged[0],
        // Every group seated in this session, so the solver blocks all of them (not just the first)
        // and the printed schedule can label the row "7,8,9" the way the official PDFs do.
        coSeatedGroupIds: merged.length > 1 ? merged : undefined,
        instructorIds: named,
        teachingInstructorIds: named.length > 0 ? [named[0]] : [],
        expectedStudents: perGroupStudents * merged.length,
      });
    }
  }
  return requirements;
}
