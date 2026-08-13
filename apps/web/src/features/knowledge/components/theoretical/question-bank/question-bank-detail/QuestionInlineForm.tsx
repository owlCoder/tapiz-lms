import type { Dispatch, SetStateAction } from "react";
import type { QuestionTagDto } from "../../../../models/QuestionBank";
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
  form: QuestionFormState;
  setForm: Dispatch<SetStateAction<QuestionFormState>>;
  bankTags: QuestionTagDto[];
  selectedTagIds: number[];
  onToggleTag: (tagId: number) => void;
}

export function QuestionInlineForm({
  form,
  setForm,
  bankTags,
  selectedTagIds,
  onToggleTag,
}: QuestionInlineFormProps) {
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
  );
}
