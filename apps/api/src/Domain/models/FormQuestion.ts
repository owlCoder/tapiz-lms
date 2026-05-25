import { Form } from "@Domain/models/Form";
import { QuestionOptions } from "@Domain/dto/forms/FormQuestionDto";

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
