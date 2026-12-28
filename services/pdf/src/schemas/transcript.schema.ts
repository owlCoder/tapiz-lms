import { z } from "zod";

const SubjectRowSchema = z.object({
  subjectName:             z.string().max(200),
  subjectCode:             z.string().max(50),
  sheetCount:              z.number(),
  attendedAllTime:         z.number(),
  totalSessionsAllTime:    z.number(),
  examsRegistered:         z.number(),
  examsPassed:             z.number(),
  examsUpcoming:           z.number(),
});

export const TranscriptBodySchema = z.object({
  student: z.object({
    name:        z.string().max(200),
    indexNumber: z.string().max(50).optional(),
  }),
  subjects: z.array(SubjectRowSchema).max(200),
});

export type TranscriptBody = z.infer<typeof TranscriptBodySchema>;
