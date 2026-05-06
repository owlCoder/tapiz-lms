import { FormQuestion } from "./FormQuestion";

export interface Form {
  id: number;
  title: string;
  description: string | null;
  publicToken: string;
  isActive: boolean;
  openAt?: string | null;
  closeAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  responses?: number;
  questions?: FormQuestion[];
}
