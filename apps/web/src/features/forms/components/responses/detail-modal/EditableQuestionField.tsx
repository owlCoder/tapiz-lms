import { useTranslation } from "react-i18next";
import { Input, Select, Textarea } from "@tapizlabs/ui";
import { CheckMark } from "../../../../../shared/components/ui/CheckMark";
import type { Question } from "./types";

interface EditableQuestionFieldProps {
  question: Question;
  value: string | string[] | undefined;
  onSetField: (questionId: number, next: string | string[]) => void;
  onToggleCheckbox: (questionId: number, option: string) => void;
}

const LABEL = "text-xs font-semibold text-txt-3";

export function EditableQuestionField({ question, value, onSetField, onToggleCheckbox }: EditableQuestionFieldProps) {
  const { t } = useTranslation("forms");

  if (question.type === "checkbox") {
    const selected = (value as string[] | undefined) ?? [];
    return (
      <fieldset className="flex flex-col gap-1">
        <legend className={`mb-1 ${LABEL}`}>{question.label}</legend>
        {(question.options ?? []).map((option) => (
          <label key={option} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-txt-1">
            <input type="checkbox" checked={selected.includes(option)} onChange={() => onToggleCheckbox(question.id, option)} className="peer sr-only" />
            <span className="rounded-[5px] peer-focus-visible:ring-2 peer-focus-visible:ring-txt-1"><CheckMark checked={selected.includes(option)} /></span>
            {option}
          </label>
        ))}
      </fieldset>
    );
  }

  const text = (value as string | undefined) ?? "";

  return (
    <label className="flex flex-col gap-1.5">
      <span className={LABEL}>{question.label}</span>
      {question.type === "radio" || question.type === "select" ? (
        <Select value={text} onChange={(event) => onSetField(question.id, event.target.value)}>
          <option value="">{t("public.selectPlaceholder")}</option>
          {(question.options ?? []).map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </Select>
      ) : question.type === "textarea" ? (
        <Textarea rows={3} value={text} onChange={(event) => onSetField(question.id, event.target.value)} />
      ) : (
        <Input type={question.type === "number" ? "number" : "text"} value={text} onChange={(event) => onSetField(question.id, event.target.value)} />
      )}
    </label>
  );
}
