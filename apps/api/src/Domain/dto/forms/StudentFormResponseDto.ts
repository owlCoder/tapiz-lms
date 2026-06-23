/** A student's own response to a form (for the "your answer" read-only view). */
export interface StudentFormResponseDto {
  id: number;
  formId: number;
  answers: Record<string, string | string[]>;
  submittedAt: Date;
}
