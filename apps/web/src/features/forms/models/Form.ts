import { FormQuestion } from "./FormQuestion";

export interface Form {
  id: number;
  assistantId: number;
  title: string;
  description: string | null;
  publicToken: string;
  isActive: boolean;
  isResultsPublic: boolean;
  openAt?: string | null;
  closeAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  responses?: number;
  questions?: FormQuestion[];
}
