export interface FormQuestionDto {
  id: number;
  label: string;
  type: string;
  required: boolean;
  options: Record<string, any>;
  position: number;
}