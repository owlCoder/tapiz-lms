import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { Pagination } from "../../../../../../shared/components/shared/Pagination";
import { ImportedQuestionEditor } from "./ImportedQuestionEditor";
import type { QuestionImportPreviewProps } from "./types";

const PAGE_SIZE = 5;

export function QuestionImportPreview({
  questions,
  onAddQuestion,
  onQuestionChange,
  onQuestionDelete,
}: QuestionImportPreviewProps) {
  const { t } = useTranslation("knowledge");
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(questions.length / PAGE_SIZE));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  if (questions.length === 0) return null;

  const start = (page - 1) * PAGE_SIZE;
  const pageQuestions = questions.slice(start, start + PAGE_SIZE);

  return (
    <div className="space-y-3 border-t border-border pt-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-txt-1">
          {t("banks.previewTitle", { count: questions.length })}
        </p>
        <Button size="sm" variant="secondary" icon={<Plus size={15} />} onClick={onAddQuestion}>
          {t("banks.newQuestion")}
        </Button>
      </div>

      <div className="space-y-2">
        {pageQuestions.map((question, pageIndex) => {
          const globalIndex = start + pageIndex;
          return (
            <ImportedQuestionEditor
              key={`${globalIndex}-${question.text.slice(0, 12)}`}
              question={question}
              index={globalIndex}
              onChange={(nextQuestion) => onQuestionChange(globalIndex, nextQuestion)}
              onDelete={() => onQuestionDelete(globalIndex)}
            />
          );
        })}
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={questions.length}
        pageSize={PAGE_SIZE}
        onChange={setPage}
      />

    </div>
  );
}
