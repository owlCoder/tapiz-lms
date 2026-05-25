import { FormQuestion } from "@Domain/models/FormQuestion";
import { FormResponse } from "@Domain/models/FormResponse";

export class Form {
  id!: number;
  title!: string;
  description!: string | null;
  publicToken!: string;
  isActive!: boolean;
  openAt!: Date | null;
  closeAt!: Date | null;
  assistantId!: number;
  createdAt!: Date;
  updatedAt!: Date;
  questions!: FormQuestion[];
  responses!: FormResponse[];
}
