import { QuestionCondition, QuestionOptions } from "./FormQuestionDto";

export interface CreateFormDto {
  title: string;
  description?: string;
  slug?: string;
  subjectId?: number | null;
  openAt?: string | null;
  closeAt?: string | null;
  questions?: {
    label: string;
    type?: string;
    required?: boolean;
    options?: QuestionOptions;
    condition?: QuestionCondition | null;
  }[];
}
