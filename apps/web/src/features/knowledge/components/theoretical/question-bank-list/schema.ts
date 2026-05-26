import { z } from "zod";

export const questionTypeSchema = z.enum(["single", "multiple", "truefalse"]);

export const importedTagSchema = z.preprocess(
  (value) => {
    if (typeof value === "string") {
      return {
        name: value,
      };
    }

    return value;
  },
  z.object({
    name: z.string().trim().min(1),
    color: z.string().trim().min(1).optional(),
  }),
);

export const importedOptionSchema = z.object({
  text: z.string().trim().min(1),
  is_correct: z.coerce.boolean(),
});

export const importedQuestionSchema = z.object({
  text: z.string().trim().min(1),
  type: questionTypeSchema.catch("single"),
  points: z.coerce.number().finite().positive().catch(1),
  explanation: z.string().catch(""),
  options: z.array(z.unknown()).catch([]),
  tags: z.array(z.unknown()).catch([]),
});

export const importPayloadSchema = z.union([
  z.array(z.unknown()),
  z.object({
    bank: z.object({ name: z.string().trim().optional() }).optional(),
    questions: z.array(z.unknown()).catch([]),
  }).loose(),
]);
