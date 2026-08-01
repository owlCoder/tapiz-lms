import { z } from "zod";

export const timetableVersionSchema = z.object({
  id: z.number().int(),
  facultyId: z.number().int(),
  studyProgramId: z.number().int(),
  semester: z.number().int(),
  academicYear: z.string(),
  status: z.enum(["draft", "published", "archived"]),
  label: z.string(),
  generatedAt: z.string().nullable(),
  publishedAt: z.string().nullable(),
  createdByUserId: z.number().int().nullable(),
  createdAt: z.string(),
});

export const timetableVersionListSchema = z.array(timetableVersionSchema);

export const timetableEntrySchema = z.object({
  id: z.number().int(),
  versionId: z.number().int(),
  subjectId: z.number().int(),
  roomId: z.number().int().nullable(),
  dayOfWeek: z.number().int(),
  startTime: z.string(),
  endTime: z.string(),
  sessionType: z.enum(["lecture", "exercise_computer", "exercise_auditory", "other"]),
  groupLabel: z.string(),
  parityWeek: z.enum(["all", "odd", "even"]),
  note: z.string(),
  instructorIds: z.array(z.number().int()),
  isLocked: z.boolean(),
  lockedByUserId: z.number().int().nullable(),
  lockedAt: z.string().nullable(),
  // Solver occurrence this entry came from; empty for hand-created entries.
  occurrenceKey: z.string(),
  studentGroupId: z.number().int().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const timetableEntryListSchema = z.array(timetableEntrySchema);

/** `timetableEntrySchema` enriched with display names, for the assistant's read-only personal view. */
export const timetableEntryWithNamesSchema = timetableEntrySchema.extend({
  subjectName: z.string(),
  roomName: z.string().nullable(),
  instructorNames: z.array(z.string()),
});

export const timetableEntryWithNamesListSchema = z.array(timetableEntryWithNamesSchema);

export const timetableChangeRequestSchema = z.object({
  id: z.number().int(),
  entryId: z.number().int(),
  requestedByUserId: z.number().int(),
  requestedByRole: z.string(),
  changeType: z.enum(["swap_instructor", "change_room", "change_time", "cancel_entry", "other"]),
  proposedInstructorId: z.number().int().nullable(),
  proposedRoomId: z.number().int().nullable(),
  proposedDayOfWeek: z.number().int().nullable(),
  proposedStartTime: z.string().nullable(),
  proposedEndTime: z.string().nullable(),
  reason: z.string(),
  status: z.enum(["pending", "approved", "rejected"]),
  decidedByUserId: z.number().int().nullable(),
  decidedAt: z.string().nullable(),
  decisionNote: z.string(),
  createdAt: z.string(),
});

export const timetableChangeRequestListSchema = z.array(timetableChangeRequestSchema);

export const timetableVersionHistorySchema = z.object({
  id: z.number().int(),
  versionId: z.number().int(),
  changedByUserId: z.number().int().nullable(),
  changeSummary: z.string(),
  snapshotJson: timetableEntryListSchema,
  createdAt: z.string(),
});

export const timetableVersionHistoryListSchema = z.array(timetableVersionHistorySchema);

export const messageResultSchema = z.object({
  message: z.string(),
});

const solverDiagnosticSchema = z.object({
  code: z.string(),
  message: z.string(),
  entityIds: z.array(z.string()),
  suggestions: z.array(z.string()),
});

/** `generateVersion`'s result — either a persisted draft version, or an infeasible report with no version created. */
export const generateVersionResultSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("generated"),
    version: timetableVersionSchema,
    // Locks carried from `basedOnVersionId` that could not be re-imposed; > 0 means the FM lost pins.
    unappliedLockCount: z.number().int(),
    // Sessions that did not fit. Non-empty means the draft is PARTIAL — every placed entry is valid,
    // but these were left out, so the UI must not present the result as a complete schedule.
    unscheduled: z.array(z.object({
      occurrenceKey: z.string(),
      subjectId: z.number().int(),
      sessionType: z.enum(["lecture", "exercise_computer", "exercise_auditory", "other"]),
      groupLabel: z.string(),
    })),
  }),
  z.object({ status: z.literal("infeasible"), diagnostics: z.array(solverDiagnosticSchema) }),
]);

export const generateFacultyScheduleResultSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("generated"),
    versions: timetableVersionListSchema,
    unscheduled: z.array(z.object({
      planIndex: z.number().int(),
      occurrenceKey: z.string(),
      subjectId: z.number().int(),
      sessionType: z.enum(["lecture", "exercise_computer", "exercise_auditory", "other"]),
      groupLabel: z.string(),
    })),
  }),
  z.object({ status: z.literal("infeasible"), diagnostics: z.array(solverDiagnosticSchema) }),
]);

export const conflictCheckResultSchema = z.array(timetableEntrySchema);

export const studentGroupSchema = z.object({
  id: z.number().int(),
  facultyId: z.number().int(),
  studyProgramId: z.number().int(),
  name: z.string(),
  parentGroupId: z.number().int().nullable(),
  studentCount: z.number().int().nullable(),
  createdAt: z.string(),
});

export const studentGroupListSchema = z.array(studentGroupSchema);

export const teacherAvailabilitySchema = z.object({
  id: z.number().int(),
  assistantId: z.number().int(),
  dayOfWeek: z.number().int(),
  startTime: z.string(),
  endTime: z.string(),
  kind: z.enum(["unavailable", "preferred", "avoid"]),
  createdAt: z.string(),
});

export const teacherAvailabilityListSchema = z.array(teacherAvailabilitySchema);

export const roomAvailabilitySchema = z.object({
  id: z.number().int(),
  roomId: z.number().int(),
  dayOfWeek: z.number().int(),
  startTime: z.string(),
  endTime: z.string(),
  createdAt: z.string(),
});

export const roomAvailabilityListSchema = z.array(roomAvailabilitySchema);
