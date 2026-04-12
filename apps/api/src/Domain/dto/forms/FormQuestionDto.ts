

export type QuestionOptions = Record<string, unknown> | unknown[];

export interface FormQuestionDto {
  id: number;
  label: string;
  type: string;
  required: boolean;
  options: QuestionOptions;
  position: number;
}
