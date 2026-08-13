import type { Form } from "./Form";

export class FormResponse {
  id!: number;
  formId!: number;
  answers!: Record<string, string | string[]>;
  submittedAt!: Date;
  ip!: string | null;
  form!: Form;
}
