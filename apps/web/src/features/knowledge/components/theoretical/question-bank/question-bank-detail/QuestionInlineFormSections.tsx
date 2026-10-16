import type { Dispatch, SetStateAction } from "react";
import { useTranslation } from "react-i18next";
import { Button, Checkbox, Input, Textarea, ToggleGroup } from "@tapizlabs/ui";
import { X } from "@tapizlabs/ui";
import type { QuestionTagDto } from "../../../../models/QuestionBank";
import type { QuestionFormState, QuestionType } from "./types";

interface FormSectionProps {
  form: QuestionFormState;
  setForm: Dispatch<SetStateAction<QuestionFormState>>;
}

export function QuestionTypeSection({ form, setForm }: FormSectionProps) {
  const { t } = useTranslation("knowledge");
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-txt-3">
        {t("banks.formTypePitanja")}
      </label>
      <ToggleGroup
        value={form.type}
        onChange={(value) => setForm((currentForm) => ({ ...currentForm, type: value as QuestionType }))}
        options={(["single", "multiple", "truefalse"] as QuestionType[]).map((questionType) => ({
          value: questionType,
          label: t(`banks.typeLabels.${questionType}`),
        }))}
      />
    </div>
  );
}

export function QuestionBodySection({ form, setForm }: FormSectionProps) {
  const { t } = useTranslation("knowledge");
  return (
    <>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-txt-3">
          {t("banks.formTextPitanja")}
        </label>
        <Textarea
          rows={3}
          value={form.text}
          onChange={(event) => setForm((currentForm) => ({ ...currentForm, text: event.target.value }))}
          className="w-full resize-none"
          placeholder={t("banks.questionPlaceholder")}
        />
      </div>

      <div className="flex items-center gap-4">
        <div className="w-32">
          <label className="mb-1.5 block text-xs font-semibold text-txt-3">
            {t("banks.formBodovi")}
          </label>
          <Input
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
            className="w-full"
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
      <label className="mb-2 block text-xs font-semibold text-txt-3">
        {t("banks.formTacanOdgovor")}
      </label>
      <ToggleGroup
        value={form.trueFalseCorrect}
        onChange={(value) => setForm((currentForm) => ({ ...currentForm, trueFalseCorrect: value as "true" | "false" }))}
        options={[
          { value: "true", label: t("banks.tfTrue") },
          { value: "false", label: t("banks.tfFalse") },
        ]}
      />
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
        <label className="text-xs font-semibold text-txt-3">
          {t("banks.formOpcijeOdgovora")}
        </label>
        <Button
          size="xs"
          variant="ghost"
          icon={<span className="text-base leading-none">+</span>}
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
          <Checkbox
            checked={option.is_correct}
            onChange={() => onSetOption(index, "is_correct", !option.is_correct)}
          />
          <Input
            value={option.text}
            onChange={(event) => onSetOption(index, "text", event.target.value)}
            className="flex-1"
            placeholder={t("banks.optionPlaceholder", { index: index + 1 })}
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
      <label className="mb-1.5 block text-xs font-semibold text-txt-3">
        {t("banks.formObjasnjenje")}
      </label>
      <Textarea
        rows={2}
        value={form.explanation}
        onChange={(event) => setForm((currentForm) => ({ ...currentForm, explanation: event.target.value }))}
        className="w-full resize-none"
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
      <label className="block text-xs font-semibold text-txt-3">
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
              className={`rounded-lg border px-2 py-1 text-xs transition-colors ${
                active
                  ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"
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
