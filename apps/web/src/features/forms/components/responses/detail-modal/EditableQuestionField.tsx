import type { Question } from "./types";
import { Select } from "@tapizlabs/ui";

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
    <p className="mb-2 text-xs font-semibold text-txt-4">{question.label}</p>
  );

  if (question.type === "checkbox") {
    const selected = (value as string[] | undefined) ?? [];
    return (
      <div className="rounded-xl border border-border/50 bg-ink-100/42 p-3.5">
        {label}
        <div className="space-y-1.5">
          {(question.options ?? []).map((option) => (
            <label key={option} className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={selected.includes(option)}
                onChange={() => onToggleCheckbox(question.id, option)}
                className="accent-primary-400"
              />
              <span className="text-sm text-txt-2">{option}</span>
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
        <Select
          value={strVal}
          onChange={(event) => onSetField(question.id, event.target.value)}
          className="h-10 w-full rounded-xl border border-border/70 bg-ink-200/65 px-3 text-sm text-txt-1 outline-none focus:border-primary-300/45"
        >
          <option value="">- odaberi -</option>
          {(question.options ?? []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </Select>
      </div>
    );
  }

  if (question.type === "textarea") {
    return (
      <div className="rounded-xl border border-border/50 bg-ink-100/42 p-3.5">
        {label}
        <textarea
          value={(value as string | undefined) ?? ""}
          onChange={(event) => onSetField(question.id, event.target.value)}
          rows={3}
          className="w-full resize-none rounded-xl border border-border/70 bg-ink-200/65 px-3 py-2.5 text-sm text-txt-1 outline-none focus:border-primary-300/45"
        />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border/50 bg-ink-100/42 p-3.5">
      {label}
      <input
        type={question.type === "number" ? "number" : "text"}
        value={(value as string | undefined) ?? ""}
        onChange={(event) => onSetField(question.id, event.target.value)}
        className="h-10 w-full rounded-xl border border-border/70 bg-ink-200/65 px-3 text-sm text-txt-1 outline-none focus:border-primary-300/45"
      />
    </div>
  );
}
