import { useTranslation } from "react-i18next";
import { Input, Plus, Select, Textarea, Trash } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { ImportedOptionRow } from "./ImportedOptionRow";
import type { ImportedQuestionEditorProps, QuestionType } from "./types";
import { ensureValidOptions, getTagsCsv, parseTagsCsv } from "./utils";

export function ImportedQuestionEditor({ question, index, onChange, onDelete }: ImportedQuestionEditorProps) {
  const { t } = useTranslation("knowledge");

  return (
    <div className="space-y-2 rounded-xl border border-border p-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-txt-4">#{index + 1}</p>
        <Button size="sm" variant="ghost" icon={<Trash size={15} />} onClick={onDelete}>
          {t("banks.deleteQuestion")}
        </Button>
      </div>

      <Textarea
        value={question.text}
        rows={2}
        onChange={(event) => onChange({ ...question, text: event.target.value })}
        className="w-full resize-none"
        placeholder={t("banks.questionPlaceholder")}
      />

      <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
        <Select
          value={question.type}
          className="w-full"
          onChange={(event) => {
            const nextType = event.target.value as QuestionType;
            onChange({ ...question, type: nextType, options: ensureValidOptions(nextType, question.options) });
          }}
        >
          <option value="single">{t("banks.typeLabels.single")}</option>
          <option value="multiple">{t("banks.typeLabels.multiple")}</option>
          <option value="truefalse">{t("banks.typeLabels.truefalse")}</option>
        </Select>
        <Input
          type="number"
          min={0.5}
          step={0.5}
          value={question.points}
          onChange={(event) => onChange({ ...question, points: Math.max(0.5, Number(event.target.value) || 1) })}
          className="w-full"
        />
        <Input
          type="text"
          value={getTagsCsv(question.tags)}
          onChange={(event) => onChange({ ...question, tags: parseTagsCsv(event.target.value) })}
          className="w-full"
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
            size="sm"
            variant="secondary"
            icon={<Plus size={15} />}
            onClick={() => onChange({ ...question, options: [...question.options, { text: "", is_correct: false }] })}
          >
            {t("banks.addOption")}
          </Button>
        )}
      </div>
    </div>
  );
}

