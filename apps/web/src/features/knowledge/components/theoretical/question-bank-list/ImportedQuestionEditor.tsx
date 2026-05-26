import { useTranslation } from "react-i18next";
import { Plus, Trash } from "../../../../../shared/components/icons";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { ImportedOptionRow } from "./ImportedOptionRow";
import type { ImportedQuestionEditorProps, QuestionType } from "./types";
import { ensureValidOptions, getTagsCsv, parseTagsCsv } from "./utils";

export function ImportedQuestionEditor({ question, index, onChange, onDelete }: ImportedQuestionEditorProps) {
  const { t } = useTranslation("knowledge");

  return (
    <div className="space-y-2 border border-border-hi bg-ink-200 p-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-txt-4">#{index + 1}</p>
        <Button size="xs" variant="secondary" icon={<Trash size={11} />} onClick={onDelete}>
          {t("banks.deleteQuestion")}
        </Button>
      </div>

      <textarea
        value={question.text}
        rows={2}
        onChange={(event) => onChange({ ...question, text: event.target.value })}
        className="w-full resize-none border border-border-hi bg-ink-300 px-3 py-2 text-sm text-txt-1 outline-none"
        placeholder={t("banks.questionPlaceholder")}
      />

      <div className="grid gap-2 md:grid-cols-3">
        <select
          value={question.type}
          className="border border-border-hi bg-ink-300 px-2 py-2 text-xs text-txt-1"
          onChange={(event) => {
            const nextType = event.target.value as QuestionType;
            onChange({ ...question, type: nextType, options: ensureValidOptions(nextType, question.options) });
          }}
        >
          <option value="single">{t("banks.typeLabels.single")}</option>
          <option value="multiple">{t("banks.typeLabels.multiple")}</option>
          <option value="truefalse">{t("banks.typeLabels.truefalse")}</option>
        </select>
        <input
          type="number"
          min={0.5}
          step={0.5}
          value={question.points}
          onChange={(event) => onChange({ ...question, points: Math.max(0.5, Number(event.target.value) || 1) })}
          className="border border-border-hi bg-ink-300 px-2 py-2 text-xs text-txt-1 outline-none"
        />
        <input
          type="text"
          value={getTagsCsv(question.tags)}
          onChange={(event) => onChange({ ...question, tags: parseTagsCsv(event.target.value) })}
          className="border border-border-hi bg-ink-300 px-2 py-2 text-xs text-txt-1 outline-none"
          placeholder={t("banks.tags.panelTitle")}
        />
      </div>

      <div className="space-y-1.5">
        {question.options.map((option, optionIndex) => (
          <ImportedOptionRow
            key={optionIndex}
            option={option}
            optionIndex={optionIndex}
            question={question}
            onQuestionChange={onChange}
          />
        ))}
        {question.type !== "truefalse" && (
          <Button
            size="xs"
            variant="secondary"
            icon={<Plus size={11} />}
            onClick={() => onChange({ ...question, options: [...question.options, { text: "", is_correct: false }] })}
          >
            {t("banks.addOption")}
          </Button>
        )}
      </div>
    </div>
  );
}
