

/** Choice labels for select/radio/checkbox questions; empty for free-text types. */
export type QuestionOptions = string[];

export interface FormQuestionDto {
  id: number;
  label: string;
  type: string;
  required: boolean;
  options: QuestionOptions;
  position: number;
}
