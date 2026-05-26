import { useTranslation } from "react-i18next";
import { Plus } from "../../../../../shared/components/icons";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { ImportedQuestionEditor } from "./ImportedQuestionEditor";
import type { QuestionImportPreviewProps } from "./types";

export function QuestionImportPreview({
  questions,
  isImporting,
  onAddQuestion,
  onImport,
  onQuestionChange,
  onQuestionDelete,
}: QuestionImportPreviewProps) {
  const { t } = useTranslation("knowledge");

  if (questions.length === 0) return null;

  return (
    <div className="space-y-3 border-t border-border pt-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-txt-3">
          {t("banks.previewTitle", { count: questions.length })}
        </p>
        <Button size="sm" variant="secondary" icon={<Plus size={12} />} onClick={onAddQuestion}>
          {t("banks.newQuestion")}
        </Button>
      </div>

      <div className="space-y-2">
        {questions.map((question, index) => (
          <ImportedQuestionEditor
            key={`${index}-${question.text.slice(0, 12)}`}
            question={question}
            index={index}
            onChange={(nextQuestion) => onQuestionChange(index, nextQuestion)}
            onDelete={() => onQuestionDelete(index)}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <Button size="sm" loading={isImporting} onClick={onImport} className="w-full sm:w-1/2 lg:w-auto">
          {t("banks.importCreate")}
        </Button>
      </div>
    </div>
  );
}
