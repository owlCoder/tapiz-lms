import { z } from "zod";

export const okResultSchema = z.object({ ok: z.literal(true) });

/**
 * Public projection of `Domain/models/Student` as actually selected by
 * `StudentBaseRepository`'s `PUBLIC_COLS`/`findById` queries (used by `filter-options` list/me/
 * pending). Mirrors `packages/sdk/typescript/src/shared/models/Student.ts`'s hand-written
 * `Student` interface — never exposes `passwordHash`/`totpSecret`/`totpRecoveryCodes`.
 */
export const studentPublicSchema = z.object({
  id: z.int(),
  smer: z.string(),
  indexNumber: z.int(),
  enrollmentYear: z.int(),
  lastName: z.string(),
  firstName: z.string(),
  email: z.string(),
  isActive: z.boolean().optional(),
  isApproved: z.boolean().optional(),
  createdAt: z.string().optional(),
  grupa: z.int().nullable().optional(),
  universityId: z.int().nullable().optional(),
  facultyId: z.int().nullable().optional(),
});

export const studentPublicListSchema = z.array(studentPublicSchema);

/** Mirrors the `PageResult<Student>` shape returned by `getAllStudentsPaged`. */
export const studentPageSchema = z.object({
  data: studentPublicListSchema,
  total: z.int(),
  page: z.int(),
  limit: z.int(),
  totalPages: z.int(),
});

/** Mirrors `IStudentBaseRepository.findFilterOptions`'s `StudentFilterOptions`. */
export const studentFilterOptionsSchema = z.object({
  smerOptions: z.array(z.string()),
  enrollmentYearOptions: z.array(z.int()),
});

/**
 * `updateStudent` returns the full DB row (`findByIdFull` merged with the patch, via
 * `StudentBaseRepository.update`'s `returning()`), which includes `passwordHash`/`totpSecret`/
 * `totpRecoveryCodes`. Those are deliberately not declared here: `respond()` ships only the
 * allowlisted fields, so an assistant updating a student never receives the student's
 * authentication secrets on the wire.
 */
export const studentFullSchema = z.object({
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
  twoFactorEnabled: z.boolean(),
  twoFactorMethod: z.string(),
  createdAt: z.string(),
  universityId: z.int().nullable(),
  facultyId: z.int().nullable(),
  allowDuplicateIndex: z.boolean(),
});
