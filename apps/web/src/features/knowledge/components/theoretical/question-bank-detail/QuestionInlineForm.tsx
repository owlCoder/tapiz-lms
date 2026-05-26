import type { Dispatch, SetStateAction } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { Check, CheckSquare, Plus, X } from "../../../../../shared/components/icons";
import type { QuestionTagDto } from "../../../models/QuestionBank";
import type { QuestionFormState, QuestionType } from "./types";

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
    <div className="animate-fade-in-up space-y-4 border border-border-hi border-t-2 border-t-primary-300 bg-ink-200 p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-primary-300/20 bg-primary-300/10">
          <CheckSquare size={14} className="text-primary-300" />
        </div>
        <p className="text-sm font-semibold text-txt-1">{title}</p>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-3">
          {t("banks.formTypePitanja")}
        </label>
        <div className="flex flex-wrap gap-2">
          {(["single", "multiple", "truefalse"] as QuestionType[]).map((questionType) => (
            <button
              key={questionType}
              type="button"
              onClick={() => setForm((currentForm) => ({ ...currentForm, type: questionType }))}
              className={`border px-3 py-1.5 text-xs ${
                form.type === questionType
                  ? "border-primary-300 bg-primary-300/10 text-primary-300"
                  : "border-border-hi bg-ink-400 text-txt-3"
              }`}
            >
              {t(`banks.typeLabels.${questionType}`)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-3">
          {t("banks.formTextPitanja")}
        </label>
        <textarea
          rows={3}
          value={form.text}
          onChange={(event) => setForm((currentForm) => ({ ...currentForm, text: event.target.value }))}
          className="w-full resize-none border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none"
          placeholder={t("banks.questionPlaceholder")}
        />
      </div>

      <div className="flex items-center gap-4">
        <div className="w-32">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-3">
            {t("banks.formBodovi")}
          </label>
          <input
            type="number"
            min={0.5}
            step={0.5}
            value={form.points}
            onChange={(event) =>
              setForm((currentForm) => ({
                ...currentForm,
                points: parseFloat(event.target.value) || 1,
              }))
            }
            className="w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none"
          />
        </div>
      </div>

      {form.type === "truefalse" && (
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-txt-3">
            {t("banks.formTacanOdgovor")}
          </label>
          <div className="flex gap-2">
            {(["true", "false"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setForm((currentForm) => ({ ...currentForm, trueFalseCorrect: value }))}
                className={`border px-4 py-1.5 text-sm transition-all duration-150 ${
                  form.trueFalseCorrect === value
                    ? "border-good bg-good/10 text-good"
                    : "border-border-hi bg-ink-400 text-txt-3"
                }`}
              >
                {value === "true" ? t("banks.tfTrue") : t("banks.tfFalse")}
              </button>
            ))}
          </div>
        </div>
      )}

      {form.type !== "truefalse" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-txt-3">
              {t("banks.formOpcijeOdgovora")}
            </label>
            <Button
              size="xs"
              variant="ghost"
              icon={<Plus size={11} />}
              onClick={() =>
                setForm((currentForm) => ({
                  ...currentForm,
                  options: [...currentForm.options, { text: "", is_correct: false }],
                }))
              }
            >
              {t("banks.addOption")}
            </Button>
          </div>
          {form.options.map((option, index) => (
            <div key={index} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOption(index, "is_correct", !option.is_correct)}
                className={`flex h-4 w-4 shrink-0 items-center justify-center border ${
                  option.is_correct ? "border-good bg-good" : "border-border-hi"
                } ${form.type === "multiple" ? "rounded-sm" : "rounded-full"}`}
              >
                {option.is_correct && <Check size={10} className="text-black" />}
              </button>
              <input
                value={option.text}
                onChange={(event) => setOption(index, "text", event.target.value)}
                className="flex-1 border border-border-hi bg-ink-400 px-2 py-1.5 text-sm text-txt-1 outline-none"
                placeholder={`Opcija ${index + 1}`}
              />
              {form.options.length > 2 && (
                <button
                  type="button"
                  onClick={() =>
                    setForm((currentForm) => ({
                      ...currentForm,
                      options: currentForm.options.filter((_, optionIndex) => optionIndex !== index),
                    }))
                  }
                  className="text-warn"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-3">
          {t("banks.formObjasnjenje")}
        </label>
        <textarea
          rows={2}
          value={form.explanation}
          onChange={(event) =>
            setForm((currentForm) => ({ ...currentForm, explanation: event.target.value }))
          }
          className="w-full resize-none border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none"
          placeholder={t("banks.explanationPlaceholder")}
        />
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-semibold uppercase tracking-wide text-txt-3">
          {t("banks.tags.panelTitle")}
        </label>
        <div className="flex flex-wrap gap-2">
          {bankTags.map((tag) => {
            const active = selectedTagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => onToggleTag(tag.id)}
                className={`border px-2 py-1 text-xs transition-colors ${
                  active
                    ? "border-primary-300 bg-primary-300/10 text-primary-300"
                    : "border-border-hi bg-ink-400 text-txt-3"
                }`}
              >
                {tag.name}
              </button>
            );
          })}
          {bankTags.length === 0 && <span className="text-xs text-txt-4">{t("banks.tags.empty")}</span>}
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-border pt-1">
        <Button
          size="sm"
          icon={<Check size={13} />}
          disabled={!canSubmit}
          loading={isPending}
          onClick={onSubmit}
        >
          {t("banks.saveQuestion")}
        </Button>
        <Button variant="secondary" size="sm" icon={<X size={13} />} onClick={onCancel} disabled={isPending}>
          {t("banks.cancel")}
        </Button>
      </div>
    </div>
  );
}
