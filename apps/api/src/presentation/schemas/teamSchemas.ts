import { z } from "zod";

const id = z.coerce.number().int().positive();

export const teamSubjectIdParamSchema = z.object({ subjectId: id });
export const teamIdParamSchema = z.object({ teamId: id });
export const teamMemberParamSchema = z.object({ teamId: id, studentId: id });

export const createTeamSchema = z.object({
  name: z.string().min(1).max(100),
  scoreColumnId: id.nullable().optional(),
});

export const updateTeamSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  scoreColumnId: id.nullable().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const addTeamMemberSchema = z.object({
  studentId: z.int().positive(),
});

export const addTeamMembersBulkSchema = z.object({
  studentIds: z.array(z.int().positive()).min(1).max(200),
});

export const randomizeTeamsSchema = z.object({
  teamSize: z.int().min(1).max(100).optional(),
  teamCount: z.int().min(1).max(100).optional(),
  namePrefix: z.string().min(1).max(80).optional(),
});
