import { z } from "zod";

const id = z.coerce.number().int().positive();
const timeString = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Vreme mora biti u formatu HH:MM");

export const sessionTypeSchema = z.enum(["lecture", "exercise_computer", "exercise_auditory", "other"]);
export const parityWeekSchema = z.enum(["all", "odd", "even"]);
export const changeTypeSchema = z.enum(["swap_instructor", "change_room", "change_time", "cancel_entry", "other"]);

// ── Versions ─────────────────────────────────────────────────────────────

const generateRequirementSchema = z.object({
  subjectId: z.number().int().positive(),
  sessionType: sessionTypeSchema,
  groupCount: z.number().int().min(1).max(50),
  schoolHours: z.number().int().min(1).max(6).optional(),
  instructorIds: z.array(z.number().int().positive()).max(20).optional().default([]),
  expectedStudents: z.number().int().min(1).max(2000).optional(),
  studentGroupId: z.number().int().positive().optional(),
  coSeatedGroupIds: z.array(z.number().int().positive()).max(50).optional(),
  teachingInstructorIds: z.array(z.number().int().positive()).max(20).optional(),
  preferredRoomIds: z.array(z.number().int().positive()).max(50).optional(),
});

const generateWorkloadSchema = z.object({
  subjectId: z.number().int().positive(),
  studentCount: z.number().int().min(1).max(2000),
  instructorIds: z.array(z.number().int().positive()).max(20).optional().default([]),
  studentGroupId: z.number().int().positive().optional(),
  exerciseGroupIds: z.array(z.number().int().positive()).max(50).optional(),
  groupSizes: z.object({
    exercise_auditory: z.number().int().min(1).max(32).optional(),
    exercise_computer: z.number().int().min(1).max(16).optional(),
  }).optional(),
  auditoryGroupsPerSession: z.number().int().min(1).max(32).optional(),
  preferredRoomIds: z.array(z.number().int().positive()).max(50).optional(),
});

const worstCaseGroupsFor = (workload: { studentCount: number; exerciseGroupIds?: number[]; groupSizes?: { exercise_auditory?: number; exercise_computer?: number } }): number => {
  const declared = workload.exerciseGroupIds?.length ?? 0;
  if (declared > 0) return 1 + 2 * declared;
  const auditorySize = Math.min(workload.groupSizes?.exercise_auditory ?? 32, 32);
  const computerSize = Math.min(workload.groupSizes?.exercise_computer ?? 16, 16);
  return 1 + Math.ceil(workload.studentCount / auditorySize) + Math.ceil(workload.studentCount / computerSize);
};

const addGenerationIssues = (
  requirements: z.infer<typeof generateRequirementSchema>[],
  workloads: z.infer<typeof generateWorkloadSchema>[],
  ctx: z.RefinementCtx,
  pathPrefix: (string | number)[] = [],
): number => {
  if (requirements.length === 0 && workloads.length === 0) {
    ctx.addIssue({ code: "custom", message: "Dodajte bar jedan predmet (ručno ili preko fonda časova)", path: [...pathPrefix, "requirements"] });
  }
  requirements.forEach((requirement, index) => {
    if (requirement.instructorIds.length === 0) {
      ctx.addIssue({ code: "custom", message: "Potreban je bar jedan izvođač", path: [...pathPrefix, "requirements", index, "instructorIds"] });
    }
  });
  workloads.forEach((workload, index) => {
    if (workload.instructorIds.length === 0) {
      ctx.addIssue({ code: "custom", message: "Potreban je bar jedan izvođač", path: [...pathPrefix, "workloads", index, "instructorIds"] });
    }
  });
  return requirements.reduce((sum, requirement) => sum + requirement.groupCount, 0)
    + workloads.reduce((sum, workload) => sum + worstCaseGroupsFor(workload), 0);
};

export const generateVersionBodySchema = z.object({
  studyProgramId: z.number().int().positive(),
  semester: z.number().int().min(1).max(8),
  academicYear: z.string().min(4).max(9),
  label: z.string().max(200).optional().default(""),
  preferredRoomIds: z.array(z.number().int().positive()).max(100).optional().default([]),
  requirements: z.array(generateRequirementSchema).max(200).optional().default([]),
  // Fond-časova-driven subjects (e.g. 2+2+0) — expanded server-side into `requirements`-shaped
  // occurrences using the subject's own weeklyHours, instead of the FM declaring each session type.
  workloads: z.array(generateWorkloadSchema).max(100).optional().default([]),
  solverTimeLimitMs: z.number().int().min(500).max(60000).optional(),
  includeSaturday: z.boolean().optional().default(false),
  // Regenerate on top of an existing version's locks: every `isLocked` entry there is re-imposed
  // as a fixed placement. Faculty ownership of the referenced version is checked server-side.
  basedOnVersionId: z.number().int().positive().optional(),
}).superRefine((d, ctx) => {
  // Generation does one sequential DB round trip per placed requirement-group (not batched); the
  // per-field bounds above allow far more groups than the solver can handle in one bounded pass,
  // which risks running past Vercel's function time limit while holding the sole pooled DB
  // connection open (see apps/api/CLAUDE.md's Vercel Serverless Constraints). Cap the total.
  //
  // A workload's exact group count needs the DB-read `weeklyHours`, which the request body can't
  // see, so it's bounded per workload from `studentCount` — which the body DOES carry. Session
  // types cap at 32 (auditorne) and 16 (računarske/laboratorijske) students, and lectures are never
  // split (Član 4.9/4.10), so the most groups one subject can yield is
  // 1 lecture + ceil(n/32) + ceil(n/16) (see workloadExpansion.ts's MAX_GROUP_SIZE — keep in sync).
  // Charging every workload the studentCount=2000 worst case (125) instead rejected any request
  // with 3+ workloads, including a 3-subject/30-student semester that really expands to ~12 groups.
  // An explicit `exerciseGroupIds` overrides the headcount-derived split (a program may declare 9
  // groups where the 32/16 caps imply 5), so it — not `studentCount` — bounds the group count when
  // present. `groupSizes` can only shrink groups, i.e. raise the count, so it is folded in too.
  const totalGroups = addGenerationIssues(d.requirements, d.workloads, ctx);
  if (totalGroups > 300) {
    ctx.addIssue({ code: "custom", message: "Previše grupa za jedno generisanje (maksimum 300 ukupno)", path: ["requirements"] });
  }
});

export const generateFacultyScheduleBodySchema = z.object({
  academicYear: z.string().min(4).max(9),
  solverTimeLimitMs: z.number().int().min(500).max(60000).optional(),
  includeSaturday: z.boolean().optional().default(false),
  plans: z.array(z.object({
    studyProgramId: z.number().int().positive(),
    semester: z.number().int().min(1).max(8),
    label: z.string().max(200).optional().default(""),
    preferredRoomIds: z.array(z.number().int().positive()).max(100).optional().default([]),
    requirements: z.array(generateRequirementSchema).max(200).optional().default([]),
    workloads: z.array(generateWorkloadSchema).max(100).optional().default([]),
  }).strict()).min(2).max(32),
}).superRefine((data, ctx) => {
  const keys = new Set<string>();
  let totalGroups = 0;
  data.plans.forEach((plan, planIndex) => {
    const key = `${plan.studyProgramId}:${plan.semester}`;
    if (keys.has(key)) {
      ctx.addIssue({ code: "custom", message: "Program i semestar smeju se pojaviti samo jednom", path: ["plans", planIndex] });
    }
    keys.add(key);
    totalGroups += addGenerationIssues(plan.requirements, plan.workloads, ctx, ["plans", planIndex]);
  });
  if (totalGroups > 600) {
    ctx.addIssue({ code: "custom", message: "Previše grupa za fakultetsko generisanje (maksimum 600 ukupno)", path: ["plans"] });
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
  studentGroupId: z.number().int().positive().nullable().optional(),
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
  studentGroupId: z.number().int().positive().nullable().optional(),
}).superRefine((d, ctx) => {
  if (d.startTime && d.endTime) entryTimeSuperRefine({ startTime: d.startTime, endTime: d.endTime }, ctx);
});

export const entryIdParamSchema = z.object({ entryId: id });

// ── Locking ──────────────────────────────────────────────────────────────

/** `instructorIds` is a raw comma-separated string (e.g. "3,7,12") — split in the route handler, not here (schemas stay transform-free so `buildOpenApiDocument.ts`'s zod-to-JSON-Schema conversion doesn't choke on `.transform()`). */
export const conflictCheckQuerySchema = z.object({
  dayOfWeek: z.coerce.number().int().min(1).max(7),
  startTime: timeString,
  endTime: timeString,
  roomId: z.coerce.number().int().positive().optional(),
  instructorIds: z.string().optional(),
}).superRefine(entryTimeSuperRefine);

// ── Student groups ───────────────────────────────────────────────────────

export const createStudentGroupBodySchema = z.object({
  studyProgramId: z.number().int().positive(),
  name: z.string().min(1).max(100),
  parentGroupId: z.number().int().positive().nullable().optional(),
  studentCount: z.number().int().min(0).max(2000).nullable().optional(),
});

export const updateStudentGroupBodySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  parentGroupId: z.number().int().positive().nullable().optional(),
  studentCount: z.number().int().min(0).max(2000).nullable().optional(),
});

export const groupIdParamSchema = z.object({ groupId: id });

// ── Teacher / room availability ──────────────────────────────────────────

const availabilityKindSchema = z.enum(["unavailable", "preferred", "avoid"]);

export const createTeacherAvailabilityBodySchema = z.object({
  assistantId: z.number().int().positive(),
  dayOfWeek: z.number().int().min(1).max(7),
  startTime: timeString,
  endTime: timeString,
  kind: availabilityKindSchema.optional().default("unavailable"),
}).superRefine(entryTimeSuperRefine);

export const teacherAvailabilityIdParamSchema = z.object({ availabilityId: id });
export const assistantIdParamSchema = z.object({ assistantId: id });

export const createRoomAvailabilityBodySchema = z.object({
  roomId: z.number().int().positive(),
  dayOfWeek: z.number().int().min(1).max(7),
  startTime: timeString,
  endTime: timeString,
}).superRefine(entryTimeSuperRefine);

export const roomAvailabilityIdParamSchema = z.object({ availabilityId: id });
export const roomIdParamSchema = z.object({ roomId: id });

// ── My timetable (assistant) ────────────────────────────────────────────

export const myTimetableQuerySchema = z.object({
  studyProgramId: z.coerce.number().int().positive(),
  semester: z.coerce.number().int().min(1).max(8),
  academicYear: z.string().min(4).max(9),
});

/** Zero-click "My Timetable" default — no program/semester picking needed, just the year. */
export const myTimetableForYearQuerySchema = z.object({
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
