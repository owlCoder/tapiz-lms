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
