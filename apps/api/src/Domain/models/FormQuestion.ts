import { Form } from "./Form";
import { QuestionOptions } from "../dto/forms/FormQuestionDto";

export class FormQuestion {
  id!: number;
  formId!: number;
  label!: string;
  type!: string;
  required!: boolean;
  options!: QuestionOptions;
  position!: number;
  createdAt!: Date;
  form!: Form;
}
