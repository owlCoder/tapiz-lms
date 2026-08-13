export type QuestionType = "text" | "number" | "textarea" | "select";

export type QuestionConditionOperator = "equals" | "notEquals" | "in";

/**
 * A question is only shown when the answer to `questionId` satisfies this rule.
 * `value` is always an array (even for a single-value equals/notEquals check) - mirrors
 * the API's wire shape (`apps/api`'s `Domain/dto/forms/FormQuestionDto.ts`).
 */
export interface QuestionCondition {
  questionId: number;
  operator: QuestionConditionOperator;
  value: string[];
}
