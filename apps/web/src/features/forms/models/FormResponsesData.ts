import { FormResponse } from "./FormResponse";

export interface FormResponsesData {
  questions: { id: number; label: string; type: string; position: number }[];
  responses: FormResponse[];
}
