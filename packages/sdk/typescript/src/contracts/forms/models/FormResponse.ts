export interface FormResponse {
  id: number;
  answers: Record<string, string | string[]>;
  submittedAt: string;
}
