import type { Form } from "../../models";
import type { PublicFormStatus } from "./types";
import { dateLocale } from "../../../../utils/date";
import type { QuestionCondition } from "../../../../types/question";

export function formatPublicFormDateTime(iso: string): string {
  return new Date(iso).toLocaleString(dateLocale(), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getPublicFormStatus(form: Form): PublicFormStatus {
  if (!form.isActive) return "closed";
  const now = Date.now();
  if (form.openAt && new Date(form.openAt).getTime() > now) return "not-yet-open";
  if (form.closeAt && new Date(form.closeAt).getTime() < now) return "closed";
  return "open";
}

export function isValidPublicForm(value: unknown): value is Form {
  const candidate = value as Partial<Form> | null;
  return Boolean(candidate?.title && Array.isArray(candidate.questions));
}

/**
 * Whether a question's `condition` (if any) is satisfied by the current answers - shared by
 * both fillers (`StudentFormFill` and this public flow) so visibility rules never drift between
 * them. Mirrors the server-side `Domain/utils/formConditions.ts` (`apps/api`) evaluation exactly.
 */
export function evaluateCondition(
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
