import { FormQuestionDto, QuestionCondition } from "../dto/forms/FormQuestionDto";

/**
 * Validates every question's `condition` in one save (create or update):
 * - `create` (no `existingQuestionIds` given): conditions aren't allowed yet, since no
 *   question in the payload has a real id to reference — see the FORM_CONDITION_INVALID
 *   dev hint for why this isn't a create-time array-index scheme instead.
 * - `update`: a condition's `questionId` must reference an id in `existingQuestionIds`
 *   (a question that already exists on the form) and must not be the question's own id.
 *   True cross-question cycles (A depends on B, B depends on A) are impossible under this
 *   rule, since every `questionId` reference must already exist before the referencing
 *   question's condition can be set — there is no way to construct a cycle without first
 *   creating a condition-free question to reference.
 */
export function validateFormConditions(
  questions: { id?: number; condition?: QuestionCondition | null }[],
  existingQuestionIds?: Set<number>,
): boolean {
  for (const q of questions) {
    if (!q.condition) continue;
    if (!existingQuestionIds) return false; // create: no question has an id yet
    if (q.condition.questionId === q.id) return false; // self-reference
    if (!existingQuestionIds.has(q.condition.questionId)) return false; // unknown/forward reference
  }
  return true;
}

/** Whether `question`'s condition (if any) is satisfied by the given answers. No condition = always visible. */
export function isQuestionVisible(
  condition: QuestionCondition | null | undefined,
  answers: Record<string, string | string[]>,
): boolean {
  if (!condition) return true;
  const answer = answers[String(condition.questionId)];
  const answerValues = Array.isArray(answer) ? answer : answer !== undefined ? [answer] : [];

  if (condition.operator === "in") {
    return answerValues.some((v) => condition.value.includes(v));
  }
  const matches = answerValues.includes(condition.value[0] ?? "");
  return condition.operator === "equals" ? matches : !matches;
}

/**
 * Every `required` question that is currently visible (its condition, if any, is satisfied
 * by `answers`) must have a non-empty answer. A hidden required question is skipped — the
 * client never showed it, so it must not block submission. Mirrors the frontend's
 * `validate()` skip-when-hidden rule (`public-form/utils.ts`) so both layers agree.
 */
export function hasMissingRequiredAnswer(
  questions: Pick<FormQuestionDto, "id" | "required" | "condition">[],
  answers: Record<string, string | string[]>,
): boolean {
  return questions.some((q) => {
    if (!q.required || !isQuestionVisible(q.condition, answers)) return false;
    const answer = answers[String(q.id)];
    return answer == null || (Array.isArray(answer) ? answer.length === 0 : String(answer).trim() === "");
  });
}
