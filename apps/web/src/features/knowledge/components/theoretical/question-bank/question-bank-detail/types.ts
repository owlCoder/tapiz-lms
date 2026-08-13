import type { QuestionDetailDto, QuestionTagDto } from "../../../../models/QuestionBank";

export type QuestionType = "single" | "multiple" | "truefalse";
export type TrueFalseCorrect = "true" | "false";

export interface QuestionFormState {
  text: string;
  type: QuestionType;
  points: number;
  explanation: string;
  options: { text: string; is_correct: boolean }[];
  trueFalseCorrect: TrueFalseCorrect;
}

export type QuestionWithTags = QuestionDetailDto & { tags?: QuestionTagDto[] };

export const TRUE_FALSE_OPTION_TEXT = {
  true: "Tačno",
  false: "Netačno",
} as const;

export function createEmptyQuestionForm(): QuestionFormState {
  return {
    text: "",
    type: "single",
    points: 1,
    explanation: "",
    options: [
      { text: "", is_correct: false },
      { text: "", is_correct: false },
    ],
    trueFalseCorrect: "true",
  };
}

export function resolveTrueFalseCorrect(options: Array<{ text: string; is_correct: boolean }>): TrueFalseCorrect {
  const correct = options.find((option) => option.is_correct);
  if (!correct) return "true";
  const value = correct.text.toLocaleLowerCase();
  if (value.includes("false") || value.includes("neta")) return "false";
  return "true";
}
