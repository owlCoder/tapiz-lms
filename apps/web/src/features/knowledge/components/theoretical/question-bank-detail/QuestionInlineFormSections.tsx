import type { Dispatch, SetStateAction } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { Check, Plus, X } from "../../../../../shared/components/icons";
import type { QuestionTagDto } from "../../../models/QuestionBank";
import type { QuestionFormState, QuestionType } from "./types";

interface FormSectionProps {
  form: QuestionFormState;
  setForm: Dispatch<SetStateAction<QuestionFormState>>;
}

export function QuestionTypeSection({ form, setForm }: FormSectionProps) {
  const { t } = useTranslation("knowledge");
  return (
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
  );
}

export function QuestionBodySection({ form, setForm }: FormSectionProps) {
  const { t } = useTranslation("knowledge");
  return (
    <>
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
    </>
  );
}

export function TrueFalseAnswerSection({ form, setForm }: FormSectionProps) {
  const { t } = useTranslation("knowledge");
  return (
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
  );
}

interface QuestionOptionsSectionProps extends FormSectionProps {
  onSetOption: (index: number, field: "text" | "is_correct", value: string | boolean) => void;
}

export function QuestionOptionsSection({ form, setForm, onSetOption }: QuestionOptionsSectionProps) {
  const { t } = useTranslation("knowledge");
  return (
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
            onClick={() => onSetOption(index, "is_correct", !option.is_correct)}
            className={`flex h-4 w-4 shrink-0 items-center justify-center border ${
              option.is_correct ? "border-good bg-good" : "border-border-hi"
            } ${form.type === "multiple" ? "rounded-sm" : "rounded-full"}`}
          >
            {option.is_correct && <Check size={10} className="text-black" />}
          </button>
          <input
            value={option.text}
            onChange={(event) => onSetOption(index, "text", event.target.value)}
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
  );
}

export function QuestionExplanationSection({ form, setForm }: FormSectionProps) {
  const { t } = useTranslation("knowledge");
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-3">
        {t("banks.formObjasnjenje")}
      </label>
      <textarea
        rows={2}
        value={form.explanation}
        onChange={(event) => setForm((currentForm) => ({ ...currentForm, explanation: event.target.value }))}
        className="w-full resize-none border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none"
        placeholder={t("banks.explanationPlaceholder")}
      />
    </div>
  );
}

interface QuestionTagsSectionProps {
  bankTags: QuestionTagDto[];
  selectedTagIds: number[];
  onToggleTag: (tagId: number) => void;
}

export function QuestionTagsSection({ bankTags, selectedTagIds, onToggleTag }: QuestionTagsSectionProps) {
  const { t } = useTranslation("knowledge");
  return (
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
  );
}
