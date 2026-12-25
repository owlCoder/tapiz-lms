import type { Form } from "./Form";
import type { QuestionCondition, QuestionOptions } from "../dto/forms/FormQuestionDto";

export class FormQuestion {
  id!: number;
  formId!: number;
  label!: string;
  type!: string;
  required!: boolean;
  options!: QuestionOptions;
  position!: number;
  condition!: QuestionCondition | null;
  createdAt!: Date;
  form!: Form;
}
