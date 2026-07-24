import { z } from "zod";

const id = z.coerce.number().int().positive();
const timeString = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Vreme mora biti u formatu HH:MM");

export const sessionTypeSchema = z.enum(["lecture", "exercise_computer", "exercise_auditory", "other"]);
export const parityWeekSchema = z.enum(["all", "odd", "even"]);
export const changeTypeSchema = z.enum(["swap_instructor", "change_room", "change_time", "cancel_entry", "other"]);

// ── Versions ─────────────────────────────────────────────────────────────

export const generateVersionBodySchema = z.object({
  studyProgramId: z.number().int().positive(),
  semester: z.number().int().min(1).max(8),
  academicYear: z.string().min(4).max(9),
  label: z.string().max(200).optional().default(""),
  requirements: z.array(z.object({
    subjectId: z.number().int().positive(),
    sessionType: sessionTypeSchema,
    groupCount: z.number().int().min(1).max(50),
    instructorIds: z.array(z.number().int().positive()).max(20).optional().default([]),
    expectedStudents: z.number().int().min(1).max(2000).optional(),
  })).min(1).max(200),
}).superRefine((d, ctx) => {
  // Generation does one sequential DB round trip per placed requirement-group (not batched); the
  // per-field bounds above (200 requirements x 50 groups) allow up to 10,000 groups, which risks
  // running past Vercel's function time limit while holding the sole pooled DB connection open
  // (see apps/api/CLAUDE.md's Vercel Serverless Constraints). Cap the total.
  const totalGroups = d.requirements.reduce((sum, r) => sum + r.groupCount, 0);
  if (totalGroups > 300) {
    ctx.addIssue({ code: "custom", message: "Previše grupa za jedno generisanje (maksimum 300 ukupno)", path: ["requirements"] });
  }
});

export const versionIdParamSchema = z.object({ versionId: id });

// ── Entries ──────────────────────────────────────────────────────────────

const entryTimeSuperRefine = (d: { startTime: string; endTime: string }, ctx: z.RefinementCtx): void => {
  if (d.endTime <= d.startTime) {
    ctx.addIssue({ code: "custom", message: "Kraj mora biti posle početka", path: ["endTime"] });
  }
};

export const createEntryBodySchema = z.object({
  subjectId: z.number().int().positive(),
  roomId: z.number().int().positive().nullable().optional(),
  dayOfWeek: z.number().int().min(1).max(7),
  startTime: timeString,
  endTime: timeString,
  sessionType: sessionTypeSchema,
  groupLabel: z.string().max(100).optional().default(""),
  parityWeek: parityWeekSchema.optional().default("all"),
  note: z.string().max(1000).optional().default(""),
  instructorIds: z.array(z.number().int().positive()).max(20).optional().default([]),
}).superRefine(entryTimeSuperRefine);

export const updateEntryBodySchema = z.object({
  subjectId: z.number().int().positive().optional(),
  roomId: z.number().int().positive().nullable().optional(),
  dayOfWeek: z.number().int().min(1).max(7).optional(),
  startTime: timeString.optional(),
  endTime: timeString.optional(),
  sessionType: sessionTypeSchema.optional(),
  groupLabel: z.string().max(100).optional(),
  parityWeek: parityWeekSchema.optional(),
  note: z.string().max(1000).optional(),
  instructorIds: z.array(z.number().int().positive()).max(20).optional(),
}).superRefine((d, ctx) => {
  if (d.startTime && d.endTime) entryTimeSuperRefine({ startTime: d.startTime, endTime: d.endTime }, ctx);
});

export const entryIdParamSchema = z.object({ entryId: id });

// ── My timetable (assistant) ────────────────────────────────────────────

export const myTimetableQuerySchema = z.object({
  studyProgramId: z.coerce.number().int().positive(),
  semester: z.coerce.number().int().min(1).max(8),
  academicYear: z.string().min(4).max(9),
});

// ── Change requests ──────────────────────────────────────────────────────

export const submitChangeRequestBodySchema = z.object({
  entryId: z.number().int().positive(),
  changeType: changeTypeSchema,
  proposedInstructorId: z.number().int().positive().optional(),
  proposedRoomId: z.number().int().positive().optional(),
  proposedDayOfWeek: z.number().int().min(1).max(7).optional(),
  proposedStartTime: timeString.optional(),
  proposedEndTime: timeString.optional(),
  reason: z.string().max(1000).optional().default(""),
}).superRefine((d, ctx) => {
  // Each changeType must carry the proposed field(s) it needs, or approval would silently no-op
  // (TimetableService.approveChangeRequest falls back to the entry's existing value when the
  // proposed field is missing).
  if (d.changeType === "swap_instructor" && d.proposedInstructorId == null) {
    ctx.addIssue({ code: "custom", message: "Potreban je predloženi instruktor", path: ["proposedInstructorId"] });
  }
  if (d.changeType === "change_room" && d.proposedRoomId == null) {
    ctx.addIssue({ code: "custom", message: "Potrebna je predložena sala", path: ["proposedRoomId"] });
  }
  if (d.changeType === "change_time") {
    if (d.proposedDayOfWeek == null) ctx.addIssue({ code: "custom", message: "Potreban je predloženi dan", path: ["proposedDayOfWeek"] });
    if (d.proposedStartTime == null) ctx.addIssue({ code: "custom", message: "Potrebno je predloženo vreme početka", path: ["proposedStartTime"] });
    if (d.proposedEndTime == null) ctx.addIssue({ code: "custom", message: "Potrebno je predloženo vreme kraja", path: ["proposedEndTime"] });
    if (d.proposedStartTime != null && d.proposedEndTime != null && d.proposedEndTime <= d.proposedStartTime) {
      ctx.addIssue({ code: "custom", message: "Kraj mora biti posle početka", path: ["proposedEndTime"] });
    }
  }
});

export const decideChangeRequestBodySchema = z.object({
  decisionNote: z.string().max(1000).optional().default(""),
});

export const changeRequestIdParamSchema = z.object({ requestId: id });
