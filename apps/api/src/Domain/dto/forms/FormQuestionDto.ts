// JSON column options — typed as object for TypeORM QueryDeepPartialEntity compatibility.
// More specific than `any` while remaining assignable to TypeORM's internal update types.
export type QuestionOptions = Record<string, unknown> | unknown[];

export interface FormQuestionDto {
  id: number;
  label: string;
  type: string;
  required: boolean;
  options: QuestionOptions;
  position: number;
}
