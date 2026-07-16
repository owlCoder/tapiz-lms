import { z } from "zod";

/** Mirrors `Domain/dto/team/TeamDto.ts` (wire shape: `Date` fields serialize to ISO strings). */
export const teamMemberSchema = z.object({
  studentId: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  indexNumber: z.int(),
  enrollmentYear: z.int(),
  smer: z.string(),
  joinedAt: z.string(),
});

export const teamSchema = z.object({
  id: z.int(),
  subjectId: z.int(),
  name: z.string(),
  createdAt: z.string(),
  members: z.array(teamMemberSchema),
});

export const teamListSchema = z.array(teamSchema);

/** `null` when the student has no team for the subject yet. */
export const myTeamResultSchema = teamSchema.nullable();

export const teamOkResultSchema = z.object({
  ok: z.literal(true),
});
