import { z } from "zod";

/** Mirrors `Domain/models/FacultyManager.ts`, minus `passwordHash` (stripped by the legacy handler before responding). */
export const facultyManagerSchema = z.object({
  id: z.int(),
  facultyId: z.int(),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  twoFactorEnabled: z.boolean().nullable(),
  twoFactorMethod: z.string().nullable(),
  totpSecret: z.string().nullable(),
  totpRecoveryCodes: z.string().nullable(),
  lastLoginAt: z.string().nullable(),
  isActive: z.boolean().nullable(),
  createdAt: z.string().nullable(),
});

export const facultyManagerListSchema = z.array(facultyManagerSchema);

/** Mirrors `adminService.resetFacultyManagerPassword`'s `{ temporaryPassword: string }` result, plus the legacy handler's fixed message. */
export const resetFacultyManagerPasswordResultSchema = z.object({
  message: z.string(),
  temporaryPassword: z.string(),
});

/** Mirrors `Domain/models/Assistant.ts`. */
export const assistantSchema = z.object({
  id: z.int(),
  email: z.string(),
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

/** Mirrors the paged projection returned by `getAllAssistantsPaged` (a `Pick` of `Assistant`, not the full model). */
export const assistantListItemSchema = z.object({
  id: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  isActive: z.boolean(),
  facultyId: z.int().nullable(),
  universityId: z.int().nullable(),
});

/** Mirrors `shared/pagination.ts`'s `PageResult<T>`. */
export const assistantPageResultSchema = z.object({
  data: z.array(assistantListItemSchema),
  total: z.int(),
  page: z.int(),
  limit: z.int(),
  totalPages: z.int(),
});

/** Mirrors `Domain/models/Student.ts` (excludes `attendances`/`studentSubjects` — not populated by `getAllStudentsPaged`). */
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

/**
 * Mirrors the actual paged projection returned by `getAllStudentsPaged`
 * (`StudentBaseRepository.findAllPaged`'s `PUBLIC_COLS`) — a `Pick` of
 * `Student`, not the full model. `studentSchema` above declares fields
 * (`passwordHash`, `twoFactorEnabled`, `twoFactorMethod`, `totpSecret`,
 * `totpRecoveryCodes`, `allowDuplicateIndex`) that this paged query never
 * selects; validating the paged response against the full schema made every
 * call to this endpoint fail `respond()`'s `safeParse` gate and 500. Follows
 * the same split `assistantListItemSchema` already uses for assistants.
 */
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

export const studentPageResultSchema = z.object({
  data: z.array(studentListItemSchema),
  total: z.int(),
  page: z.int(),
  limit: z.int(),
  totalPages: z.int(),
});
