import type { FormQuestion } from "./FormQuestion";
import type { FormResponse } from "./FormResponse";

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
