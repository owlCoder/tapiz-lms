import { FormResponse } from "./FormResponse";

export interface FormResponsesData {
  questions: { id: number; label: string; type: string; required: boolean; options?: string[]; position: number }[];
  responses: FormResponse[];
}
