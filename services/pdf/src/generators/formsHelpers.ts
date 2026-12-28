import { formatDateTime } from "../helpers/text";
import type { FormsBody } from "../schemas/forms.schema";

export function buildFormsTitle(body: FormsBody): { title: string; subtitle: string } {
  const title = body.formTitle ?? "Odgovori";
  const last = body.responses.length ? formatDateTime(body.responses[0]!.submittedAt) : "Nema";
  return {
    title,
    subtitle: `Ukupno odgovora: ${body.responses.length} | Poslednji: ${last}`,
  };
}

export function buildFormsTableBody(body: FormsBody): string[][] {
  return body.responses.map((r, idx) => [
    String(idx + 1),
    formatDateTime(r.submittedAt),
    ...body.questions.map((q) => {
      let v = r.answers[String(q.id)];
      if (Array.isArray(v)) v = (v as unknown[]).filter(Boolean).join(", ");
      return v != null ? String(v) : "";
    }),
  ]);
}

export function buildFormsColumnStyles(questionCount: number, pageW: number): Record<number, { cellWidth: number }> {
  const remaining = pageW - 8 - 28 - 24;
  const perQuestion = questionCount > 0 ? remaining / questionCount : remaining;
  return [8, 28, ...Array.from({ length: questionCount }, () => perQuestion)].reduce<Record<number, { cellWidth: number }>>(
    (acc, w, i) => {
      acc[i] = { cellWidth: w };
      return acc;
    },
    {},
  );
}
