import { z } from "zod";

export const FormsBodySchema = z.object({
  formTitle: z.string().max(200).optional(),
  questions: z.array(z.object({
    id:    z.union([z.string().max(100), z.number()]),
    label: z.string().max(500),
    type:  z.string().max(50).optional(),
  })).max(200),
  responses: z.array(z.object({
    submittedAt: z.string().max(50),
    answers:     z.record(z.string().max(100), z.unknown()),
  })).max(2000),
});

export type FormsBody    = z.infer<typeof FormsBodySchema>;
export type QuestionDef  = FormsBody["questions"][number];
export type ResponseDef  = FormsBody["responses"][number];
