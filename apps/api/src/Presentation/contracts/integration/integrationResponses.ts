import { z } from "zod";

export const integrationGradeSchema = z.object({
  studentId: z.number().int(),
  studentIndexNumber: z.number().int(),
  studentFirstName: z.string(),
  studentLastName: z.string(),
  subjectId: z.number().int(),
  subjectName: z.string(),
  columnId: z.number().int(),
  columnName: z.string(),
  value: z.string().nullable(),
});

export const integrationGradeListSchema = z.array(integrationGradeSchema);

export const integrationStudentSchema = z.object({
  id: z.number().int(),
  smer: z.string(),
  indexNumber: z.number().int(),
  enrollmentYear: z.number().int(),
  lastName: z.string(),
  firstName: z.string(),
  email: z.string(),
  universityId: z.number().int().nullable(),
  facultyId: z.number().int().nullable(),
});

export const integrationStudentListSchema = z.array(integrationStudentSchema);
