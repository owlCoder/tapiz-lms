import { FormQuestion } from "./FormQuestion";

export interface Form {
  id: number;
  title: string;
  description: string | null;
  publicToken: string; 
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  responses?: number;       // broj odgovora (dolazi sa bekenda)
  questions?: FormQuestion[];
}