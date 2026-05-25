import { QuestionOptions } from "@Domain/dto/forms/FormQuestionDto";

export interface UpdateFormDto {
  title?: string;
  description?: string;
  isActive?: boolean;
  openAt?: string | null;
  closeAt?: string | null;
  slug?: string;
  questions?: {
    id?: number;
    label: string;
    type?: string;
    required?: boolean;
    options?: QuestionOptions;
    position?: number;
  }[];
}
