import { z } from "zod";

/** Safe subset of `Domain/models/Assistant` as selected by `ASSISTANT_SAFE_COLS` in `SubjectBaseRepository` — never leaks passwordHash/totpSecret. */
const subjectAssistantSummarySchema = z.object({
  id: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  isActive: z.boolean(),
});

/**
 * Mirrors `Domain/models/Subject` as actually populated by `SubjectBaseRepository.rowToSubject`.
 * `assistant` is only populated by `findAll`/`findById` (left-joined); routes backed by
 * `findAllByAssistant`/`findStudentSubjects`/`findBrowsableSubjects`/`findSubjectsByAssistant`/
 * `findInactiveByAssistant` build the model via `Object.assign(new Subject(), row)` without the
 * join, so `assistant` is legitimately absent there — kept optional to match both call paths
 * exactly rather than forcing a join that doesn't exist on the legacy handler.
 */
export const subjectSchema = z.object({
  id: z.int(),
  name: z.string(),
  code: z.string(),
  academicYear: z.string(),
  sortOrder: z.int(),
  absenceThreshold: z.int(),
  sessionTypeLimits: z.record(z.string(), z.int()),
  weeklyHours: z.record(z.string(), z.int()),
  studyProgramId: z.int().nullable(),
  minAttendancePct: z.int().min(0).max(100).nullable(),
  // Per-subject rotating-QR cadence in seconds; `null` = inherit the global default.
  // Additive and nullable, so existing clients that ignore it are unaffected.
  qrRotateIntervalSec: z.int().min(10).max(300).nullable(),
  isActive: z.boolean(),
  allowSelfEnrollment: z.boolean(),
  enrollCode: z.string().nullable().optional(),
  smer: z.string(),
  createdAt: z.string(),
  assistant: subjectAssistantSummarySchema.optional(),
});

export const subjectListSchema = z.array(subjectSchema);

/** Response for `subjectCreateFromTemplate` — reports what actually got cloned alongside the new subject. */
export const subjectFromTemplateResultSchema = z.object({
  subject: subjectSchema,
  sheetCloned: z.boolean(),
  clonedColumnCount: z.int(),
  columnCloneIncomplete: z.boolean(),
  copiedAssistantCount: z.int(),
  copiedMaterialCount: z.int(),
  copiedSyllabusWeekCount: z.int(),
  copiedSheetCount: z.int(),
  copiedQuizCount: z.int(),
  copiedFormCount: z.int(),
  copiedPostTemplateCount: z.int(),
});

export const subjectTemplatePreviewSchema = z.object({
  syllabusWeeks: z.int(),
  scoreSheets: z.int(),
  scoreColumns: z.int(),
  quizzes: z.int(),
  forms: z.int(),
  materials: z.int(),
  postTemplates: z.int(),
  assistants: z.int(),
  deadlineShiftDays: z.int(),
});

/** Mirrors `Student` projection assembled by `SubjectEnrollmentRepository.findSubjectStudents`. */
const subjectStudentSummarySchema = z.object({
  id: z.int(),
  smer: z.string(),
  indexNumber: z.int(),
  enrollmentYear: z.int(),
  lastName: z.string(),
  firstName: z.string(),
  grupa: z.int().nullable(),
});

/** Mirrors `Domain/models/StudentSubject` as returned by `getSubjectStudents`. */
export const subjectStudentEnrollmentSchema = z.object({
  id: z.int(),
  enrolledAt: z.string(),
  student: subjectStudentSummarySchema,
});

export const subjectStudentEnrollmentListSchema = z.array(subjectStudentEnrollmentSchema);

/** Mirrors `Student` projection selected by `findAvailableStudentsPaged` (no email/isActive/isApproved — narrower than `studentPublicSchema`). */
const availableStudentSchema = z.object({
  id: z.int(),
  smer: z.string(),
  indexNumber: z.int(),
  enrollmentYear: z.int(),
  lastName: z.string(),
  firstName: z.string(),
});

/** Mirrors the `PageResult<Student>` shape returned by `getAvailableStudents`. */
export const availableStudentsPageSchema = z.object({
  data: z.array(availableStudentSchema),
  total: z.int(),
  page: z.int(),
  limit: z.int(),
  totalPages: z.int(),
});

/** Mirrors `PageResult<StudentSubject>` returned by `getSubjectStudentsPaged`. */
export const enrolledStudentsPageSchema = z.object({
  data: z.array(subjectStudentEnrollmentSchema),
  total: z.int(),
  page: z.int(),
  limit: z.int(),
  totalPages: z.int(),
});

/** Mirrors `Domain/dto/subject/SubjectAssistantDto` as returned by `getSubjectAssistants`. */
export const subjectAssistantDtoSchema = z.object({
  id: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  isOwner: z.boolean(),
});

export const subjectAssistantDtoListSchema = z.array(subjectAssistantDtoSchema);

/** Mirrors the legacy handlers' plain `{ message: "..." }` bodies (Serbian, developer-authored, not yet on the success-i18n catalog). */
export const subjectMessageSchema = z.object({
  message: z.string(),
});

export const subjectEnrollCodeSchema = z.object({
  enrollCode: z.string(),
});

/** Mirrors Tapiz Storage v2's `GET /api/v2/usage` response shape (`UsageState`, `quotaService.ts`). */
export const subjectStorageUsageSchema = z.object({
  scope: z.string(),
  limitBytes: z.number().nullable(),
  usedBytes: z.number(),
  freeBytes: z.number().nullable(),
  usedPct: z.number().nullable(),
  softThresholdPct: z.number(),
  state: z.enum(["ok", "warning", "exceeded"]),
});
