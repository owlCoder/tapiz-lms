import { QuestionOptions } from "./FormQuestionDto";

export interface CreateFormDto {
  title: string;
  description?: string;
  slug?: string;
  questions?: {
    label: string;
    type?: string;
    required?: boolean;
    options?: QuestionOptions;
  }[];
}
