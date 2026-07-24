import { z } from "zod";

/**
 * Plain `{ message }` body with no `code` — every message-only faculty-manager route
 * (`delete department/chair`, `assign/unassign assistant`, `update assistant`, `activate
 * assistant/student`, `approve student`) calls bare `c.json({ message: "..." })` today, never
 * the `code`-carrying success envelope (`successEnvelopeSchema()` from `auth`/other domains
 * requires `code`). Kept distinct from `successEnvelopeSchema()` so this migration doesn't
 * silently start requiring a `code` field these routes never sent.
 */
export const messageOnlyResultSchema = z.object({
  message: z.string(),
});

/** Mirrors `Domain/models/FacultyManager.ts`'s `FacultyManager`, with `passwordHash`/`totpSecret`/`totpRecoveryCodes` stripped — `GET /me` deletes those three fields before responding. */
export const facultyManagerProfileSchema = z.object({
  id: z.int(),
  facultyId: z.int(),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  twoFactorEnabled: z.boolean().nullable(),
  twoFactorMethod: z.string().nullable(),
  lastLoginAt: z.string().nullable(),
  isActive: z.boolean().nullable(),
  createdAt: z.string().nullable(),
});

/** Mirrors `Domain/models/Department.ts`'s `Department`. */
export const departmentSchema = z.object({
  id: z.int(),
  facultyId: z.int(),
  name: z.string(),
  shortName: z.string().nullable(),
  isActive: z.boolean().nullable(),
  createdAt: z.string().nullable(),
});

/** Mirrors `Domain/models/Chair.ts`'s `Chair`. */
export const chairSchema = z.object({
  id: z.int(),
  departmentId: z.int(),
  name: z.string(),
  shortName: z.string().nullable(),
  isActive: z.boolean().nullable(),
  createdAt: z.string().nullable(),
});

/** Mirrors `Domain/models/StudyProgram.ts`'s `StudyProgram`. */
export const studyProgramSchema = z.object({
  id: z.int(),
  facultyId: z.int(),
  name: z.string(),
  shortName: z.string(),
  fullName: z.string().nullable(),
  englishName: z.string().nullable(),
  isActive: z.boolean().nullable(),
  createdAt: z.string().nullable(),
});

/** Mirrors `IFacultyManagerService.getAssistants`'s `Pick<Assistant, ...>` projection (list view — no password/2FA fields). */
export const assistantListItemSchema = z.object({
  id: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  isActive: z.boolean(),
  departmentId: z.int().nullable(),
  chairId: z.int().nullable(),
});

/** Mirrors `Domain/models/Assistant.ts`'s `Assistant` as returned by `getAssistantById` — full model, including 2FA metadata but not secrets/hash (route never strips `passwordHash`/`totpSecret` here, so this mirrors the service's actual return shape 1:1). */
export const assistantDetailSchema = z.object({
  id: z.int(),
  email: z.string(),
  passwordHash: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  isActive: z.boolean(),
  lastLoginAt: z.string().nullable(),
  twoFactorEnabled: z.boolean(),
  twoFactorMethod: z.string(),
  totpSecret: z.string().nullable(),
  totpRecoveryCodes: z.string().nullable(),
  createdAt: z.string(),
  universityId: z.int().nullable(),
  facultyId: z.int().nullable(),
  departmentId: z.int().nullable(),
  chairId: z.int().nullable(),
});

/** Mirrors `Domain/models/Student.ts`'s `Student` as returned by `getStudentById` (`findByIdFull` — full model). */
export const studentSchema = z.object({
  id: z.int(),
  smer: z.string(),
  indexNumber: z.int(),
  enrollmentYear: z.int(),
  lastName: z.string(),
  firstName: z.string(),
  email: z.string(),
  passwordHash: z.string(),
  grupa: z.int().nullable(),
  isActive: z.boolean(),
  isApproved: z.boolean(),
  twoFactorEnabled: z.boolean(),
  twoFactorMethod: z.string(),
  totpSecret: z.string().nullable(),
  totpRecoveryCodes: z.string().nullable(),
  createdAt: z.string(),
  universityId: z.int().nullable(),
  facultyId: z.int().nullable(),
  allowDuplicateIndex: z.boolean(),
});

/** Mirrors `StudentBaseRepository.findByFaculty`/`findPendingByFaculty`'s `PUBLIC_COLS` projection (list view — no password/2FA fields), same split as `assistantListItemSchema`. */
export const studentListItemSchema = z.object({
  id: z.int(),
  smer: z.string(),
  indexNumber: z.int(),
  enrollmentYear: z.int(),
  lastName: z.string(),
  firstName: z.string(),
  email: z.string(),
  grupa: z.int().nullable(),
  isActive: z.boolean(),
  isApproved: z.boolean(),
  createdAt: z.string(),
  universityId: z.int().nullable(),
  facultyId: z.int().nullable(),
});

/** Mirrors `Domain/dto/analytics/FacultyAnalyticsDto.ts`'s `FacultyKpiSummary`. */
export const facultyKpiSummarySchema = z.object({
  subjectActivity: z.array(
    z.object({
      subjectId: z.int(),
      subjectName: z.string(),
      activeQuizCount: z.int(),
      postCount: z.int(),
      sessionCount: z.int(),
      avgAttendanceRate: z.number().nullable(),
    }),
  ),
  atRiskStudents: z.array(
    z.object({
      studentId: z.int(),
      studentName: z.string(),
      subjectId: z.int(),
      subjectName: z.string(),
      absences: z.int(),
      totalSessions: z.int(),
    }),
  ),
  totalActiveAssistants: z.int(),
  totalActiveStudents: z.int(),
});

/** Shared shape for each of the 4 sub-scores in `facultyHealthScoreSchema` — mirrors `HealthSubScore`. */
const healthSubScoreSchema = z.object({
  score: z.number(),
  weight: z.number(),
  detail: z.record(z.string(), z.number().nullable()),
});

/** Mirrors `Domain/dto/analytics/FacultyAnalyticsDto.ts`'s `FacultyHealthScore`. */
export const facultyHealthScoreSchema = z.object({
  score: z.int(),
  band: z.enum(["green", "yellow", "red"]),
  attendance: healthSubScoreSchema,
  grades: healthSubScoreSchema,
  activity: healthSubScoreSchema,
  licenseUtilization: healthSubScoreSchema,
});

/** Mirrors `Domain/dto/analytics/FacultyAnalyticsDto.ts`'s `AssistantWorkloadKpi`. */
export const assistantWorkloadKpiSchema = z.object({
  assistantId: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  subjectCount: z.int(),
  sessionCount: z.int(),
  studentCount: z.int(),
});

/** Mirrors `FacultyManagerDepartmentService.getSubjects`'s `SubjectListItem` projection — FM-scoped subject listing for department assignment. */
export const departmentSubjectItemSchema = z.object({
  id: z.int(),
  name: z.string(),
  code: z.string(),
  isActive: z.boolean(),
  departmentId: z.int().nullable(),
  assistant_id: z.int(),
  weeklyHours: z.record(z.string(), z.int()),
  studyProgramId: z.int().nullable(),
});

/** Mirrors `Domain/dto/analytics/FacultyAnalyticsDto.ts`'s `DepartmentComparisonRow` — one row per department, plus a synthetic "unassigned" row (`departmentId: null`) for subjects/assistants with no department link. */
export const departmentComparisonRowSchema = z.object({
  departmentId: z.int().nullable(),
  departmentName: z.string(),
  subjectCount: z.int(),
  assistantCount: z.int(),
  studentCount: z.int(),
  avgAttendanceRate: z.number().nullable(),
  avgGrade: z.number().nullable(),
});
