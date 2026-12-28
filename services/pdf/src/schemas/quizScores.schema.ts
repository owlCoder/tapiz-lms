import { z } from "zod";

export const QuizScoresBodySchema = z.object({
  bankName: z.string().max(200),
  rows: z.array(z.object({
    quizTitle:    z.string().max(300),
    studentIndex: z.string().max(30),
    firstName:    z.string().max(100),
    lastName:     z.string().max(100),
    score:        z.number(),
    maxScore:     z.number(),
    submittedAt:  z.string().max(50),
  })).max(5000),
});

export type QuizScoresBody = z.infer<typeof QuizScoresBodySchema>;
