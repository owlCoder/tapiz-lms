import type { TimetableSessionType } from "../../../../Domain/dto/timetable/TimetableDto";
import type { GenerateRequirement } from "../../../../Domain/services/timetable/ITimetableService";

/**
 * Max students per exercise group, per Pravilnik o izradi rasporeda (FTN), Član 4, tačke 8/11/12:
 * auditorne vežbe do 32 studenta po izvođaču, računarske/laboratorijske do 16 po izvođaču.
 * Lectures are never split — Član 4.9/4.10: predavanje se drži za sve grupe zajedno (SVI).
 */
// Keep in sync with `timetableSchemas.ts`'s `worstCaseGroupsFor` (which bounds a workload as
// 1 lecture + ceil(n/32) + ceil(n/16) from these same caps) and with `GenerateVersionForm.tsx`'s
// client-side preview copy of this table.
const MAX_GROUP_SIZE: Partial<Record<TimetableSessionType, number>> = {
  exercise_auditory: 32,
  exercise_computer: 16,
};

export interface SubjectWorkload {
  subjectId: number;
  /** Hours/week per session type — subject's `weeklyHours` field, e.g. { lecture: 2, exercise_auditory: 2 }. */
  weeklyHours: Record<string, number>;
  /** Total enrolled student count for this subject — drives auto-computed exercise group count. */
  studentCount: number;
  instructorIds: number[];
  studentGroupId?: number;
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
    const maxGroupSize = MAX_GROUP_SIZE[sessionType as TimetableSessionType];
    const groupCount = maxGroupSize != null && workload.studentCount > 0
      ? Math.max(1, Math.ceil(workload.studentCount / maxGroupSize))
      : 1;
    requirements.push({
      subjectId: workload.subjectId,
      sessionType: sessionType as TimetableSessionType,
      groupCount,
      // The fond's hour count is the block length, not just a "this session type exists" flag —
      // a 3-hour lecture must be scheduled as one 165-minute block, not a generic 90-minute one.
      schoolHours: hours,
      instructorIds: workload.instructorIds,
      expectedStudents: workload.studentCount > 0 ? Math.ceil(workload.studentCount / groupCount) : undefined,
      studentGroupId: workload.studentGroupId,
    });
  }
  return requirements;
}
