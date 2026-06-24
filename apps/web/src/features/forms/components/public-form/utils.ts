import type { Form } from "../../models";
import type { PublicFormStatus } from "./types";
import { dateLocale } from "../../../../utils/date";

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
