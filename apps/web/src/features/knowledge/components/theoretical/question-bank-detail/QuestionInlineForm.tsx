import type { Dispatch, SetStateAction } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import { Check, CheckSquare, X } from "@tapizlabs/ui";
import type { QuestionTagDto } from "../../../models/QuestionBank";
import type { QuestionFormState } from "./types";
import {
  QuestionBodySection,
  QuestionExplanationSection,
  QuestionOptionsSection,
  QuestionTagsSection,
  QuestionTypeSection,
  TrueFalseAnswerSection,
} from "./QuestionInlineFormSections";

interface QuestionInlineFormProps {
  title: string;
  form: QuestionFormState;
  setForm: Dispatch<SetStateAction<QuestionFormState>>;
  onSubmit: () => void;
  onCancel: () => void;
  isPending: boolean;
  bankTags: QuestionTagDto[];
  selectedTagIds: number[];
  onToggleTag: (tagId: number) => void;
}

export function QuestionInlineForm({
  title,
  form,
  setForm,
  onSubmit,
  onCancel,
  isPending,
  bankTags,
  selectedTagIds,
  onToggleTag,
}: QuestionInlineFormProps) {
  const { t } = useTranslation("knowledge");
  const canSubmit =
    form.text.trim() &&
    (form.type === "truefalse" || (form.options.length >= 2 && form.options.some((option) => option.is_correct)));

  const setOption = (index: number, field: "text" | "is_correct", value: string | boolean) => {
    setForm((currentForm) => {
      const nextOptions = [...currentForm.options];
      nextOptions[index] = { ...nextOptions[index], [field]: value };
      if (field === "is_correct" && value === true && currentForm.type === "single") {
        return {
          ...currentForm,
          options: nextOptions.map((option, optionIndex) => ({
            ...option,
            is_correct: optionIndex === index,
          })),
        };
      }
      return { ...currentForm, options: nextOptions };
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-ink-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <CheckSquare size={16} className="text-primary-300" />
          <p className="text-sm font-semibold text-txt-1">{title}</p>
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-border bg-ink-200 p-4">
        <QuestionTypeSection form={form} setForm={setForm} />
        <QuestionBodySection form={form} setForm={setForm} />

        {form.type === "truefalse" && (
          <TrueFalseAnswerSection form={form} setForm={setForm} />
        )}

        {form.type !== "truefalse" && (
          <QuestionOptionsSection form={form} setForm={setForm} onSetOption={setOption} />
        )}

        <QuestionExplanationSection form={form} setForm={setForm} />
        <QuestionTagsSection bankTags={bankTags} selectedTagIds={selectedTagIds} onToggleTag={onToggleTag} />
      </div>

      <div className="flex gap-2">
        <Button
          fullWidth
          icon={<Check size={14} />}
          disabled={!canSubmit}
          loading={isPending}
          onClick={onSubmit}
        >
          {t("banks.saveQuestion")}
        </Button>
        <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onCancel} disabled={isPending}>
          {t("banks.cancel")}
        </Button>
      </div>
    </div>
  );
}
