import type { Question } from "./types";

interface EditableQuestionFieldProps {
  question: Question;
  value: string | string[] | undefined;
  onSetField: (questionId: number, next: string | string[]) => void;
  onToggleCheckbox: (questionId: number, option: string) => void;
}

export function EditableQuestionField({
  question,
  value,
  onSetField,
  onToggleCheckbox,
}: EditableQuestionFieldProps) {
  const label = (
    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-txt-4)]">{question.label}</p>
  );

  if (question.type === "checkbox") {
    const selected = (value as string[] | undefined) ?? [];
    return (
      <div>
        {label}
        <div className="space-y-1.5">
          {(question.options ?? []).map((option) => (
            <label key={option} className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={selected.includes(option)}
                onChange={() => onToggleCheckbox(question.id, option)}
                className="accent-[var(--color-primary-400)]"
              />
              <span className="text-sm text-[var(--color-txt-2)]">{option}</span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (question.type === "radio" || question.type === "select") {
    const strVal = (value as string | undefined) ?? "";
    return (
      <div>
        {label}
        <select
          value={strVal}
          onChange={(event) => onSetField(question.id, event.target.value)}
          className="w-full border border-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-2.5 py-1.5 text-sm text-[var(--color-txt-1)] outline-none"
        >
          <option value="">— odaberi —</option>
          {(question.options ?? []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (question.type === "textarea") {
    return (
      <div>
        {label}
        <textarea
          value={(value as string | undefined) ?? ""}
          onChange={(event) => onSetField(question.id, event.target.value)}
          rows={3}
          className="w-full resize-none border border-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-2.5 py-1.5 text-sm text-[var(--color-txt-1)] outline-none"
        />
      </div>
    );
  }

  return (
    <div>
      {label}
      <input
        type={question.type === "number" ? "number" : "text"}
        value={(value as string | undefined) ?? ""}
        onChange={(event) => onSetField(question.id, event.target.value)}
        className="w-full border border-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-2.5 py-1.5 text-sm text-[var(--color-txt-1)] outline-none"
      />
    </div>
  );
}
