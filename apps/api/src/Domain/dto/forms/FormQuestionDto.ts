/** Choice labels for select/radio/checkbox questions; empty for free-text types. */
export type QuestionOptions = string[];

export type QuestionConditionOperator = "equals" | "notEquals" | "in";

/**
 * A question is only shown when the answer to `questionId` satisfies this rule.
 * `questionId` must reference a question earlier in the form (enforced at save time,
 * not here) — no forward references or cycles. `value` is always a string array (even
 * for a single-value `equals`/`notEquals` check) so the wire schema never needs a
 * `string | string[]` union — that shape breaks Kotlin codegen when nested in an object
 * (see `apps/api/MAP.md`'s codegen gotchas), and `condition` flows through Android-targeted
 * form contracts.
 */
export interface QuestionCondition {
  questionId: number;
  operator: QuestionConditionOperator;
  value: string[];
}

export interface FormQuestionDto {
  id: number;
  label: string;
  type: string;
  required: boolean;
  options: QuestionOptions;
  position: number;
  condition: QuestionCondition | null;
}
