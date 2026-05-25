import { QuestionOptions } from "./FormQuestionDto";

export interface CreateFormDto {
  title: string;
  description?: string;
  slug?: string;
  openAt?: string | null;
  closeAt?: string | null;
  questions?: {
    label: string;
    type?: string;
    required?: boolean;
    options?: QuestionOptions;
  }[];
}
