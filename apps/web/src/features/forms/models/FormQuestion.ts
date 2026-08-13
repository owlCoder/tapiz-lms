import { QuestionCondition, QuestionType } from "./question";

export interface FormQuestion {
  id?: number;
  label: string;
  type: QuestionType;
  required: boolean;
  options: string[];
  position?: number;
  condition?: QuestionCondition | null;
}
