import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import { Skeleton } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { Book, Plus, Trash } from "@tapizlabs/ui";
import {
  QuestionCard,
  QuestionInlineForm,
  useQuestionBankDetailManager,
  type QuestionWithTags,
} from "./question-bank-detail";

interface Props {
  bankId: number;
  bankName: string;
  subjectId: number;
  autoOpenForm?: boolean;
  mode?: "questions" | "new-question";
  onOpenTags?: () => void;
  onRequestClose?: () => void;
}

const FORM_CLOSE_DELAY_MS = 180;

function QuestionListSkeleton() {
  return (
    <div className="animate-pulse space-y-2">
      {[0, 1, 2].map((index) => (
        <div key={index} className="space-y-2 border border-border-hi bg-ink-300 px-4 py-3">
          <div className="flex justify-between gap-3">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-4 w-full" />
            </div>
            <div className="flex shrink-0 gap-1.5">
              <Skeleton className="h-6 w-6" />
              <Skeleton className="h-6 w-6" />
            </div>
          </div>
          <div className="space-y-1 pl-2">
            {[0, 1, 2].map((optionIndex) => (
              <div key={optionIndex} className="flex items-center gap-2">
                <Skeleton className="h-3 w-3 rounded-full" />
                <Skeleton className="h-3 w-36" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function QuestionBankDetailSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>
      <Skeleton className="h-8 w-full" />
      <QuestionListSkeleton />
    </div>
  );
}

export function QuestionBankDetail({
  bankId,
  bankName,
  subjectId,
  autoOpenForm = false,
  mode = "questions",
  onOpenTags,
  onRequestClose,
}: Props) {
  const { t } = useTranslation("knowledge");
  const [isFormClosing, setIsFormClosing] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const manager = useQuestionBankDetailManager({ bankId, subjectId, autoOpenForm });

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  if (manager.isLoading) return <QuestionBankDetailSkeleton />;
  if (!manager.bank) return null;

  const showQuestionList = mode === "questions" && !manager.isFormOpen;
  const showForm = mode === "new-question" || manager.isFormOpen || isFormClosing;

  const handleCancelForm = () => {
    if (mode === "new-question") {
      onRequestClose?.();
      return;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    setIsFormClosing(true);
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      setIsFormClosing(false);
      manager.cancelForm();
    }, FORM_CLOSE_DELAY_MS);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-ink-200 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-txt-4">
              {mode === "new-question" ? t("banks.newQuestion") : t("banks.viewQuestions")}
            </p>
            <h3 className="mt-1 text-xl font-semibold text-txt-1">{bankName}</h3>
            <p className="mt-1 text-sm text-txt-4">
              {t("banks.questions_other", { count: manager.totalQuestions })}
            </p>
          </div>
          {mode === "questions" && !manager.isFormOpen && (
            <div className="flex flex-wrap gap-2">
              {onOpenTags && (
                <Button size="sm" variant="secondary" icon={<Book size={14} />} onClick={onOpenTags}>
                  {t("banks.tags.panelTitle")}
                </Button>
              )}
              <Button size="sm" icon={<Plus size={15} />} onClick={manager.openNew}>
                {t("banks.addQuestion")}
              </Button>
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div className={`transition-all duration-200 ${isFormClosing ? "translate-x-2 opacity-0" : "translate-x-0 opacity-100"}`}>
          <QuestionInlineForm
            title={manager.editingQuestion ? t("banks.editQuestionTitle") : t("banks.newQuestion")}
            form={manager.form}
            setForm={manager.setForm}
            onSubmit={manager.submitQuestion}
            onCancel={handleCancelForm}
            isPending={manager.isSaving}
            bankTags={manager.bankTags}
            selectedTagIds={manager.selectedTagIds}
            onToggleTag={manager.toggleTag}
          />
        </div>
      )}

      {showQuestionList && (
        <div className="rounded-xl border border-border bg-ink-200 p-3">
          <SearchInput
            value={manager.searchInput}
            onChange={manager.setSearchInput}
            placeholder={t("banks.searchQuestions")}
            className="w-full"
            inputClassName="input-field w-full text-sm"
          />
        </div>
      )}

      {showQuestionList && manager.isQuestionsLoading ? (
        <QuestionListSkeleton />
      ) : showQuestionList && manager.totalQuestions === 0 ? (
        <div className="border border-dashed border-border-hi py-10 text-center">
          <p className="text-sm text-txt-3">
            {manager.search ? t("banks.noQuestionsSearch") : t("banks.noQuestionsEmpty")}
          </p>
        </div>
      ) : showQuestionList ? (
        <>
          <div className="space-y-3">
            {manager.questions.map((question: QuestionWithTags, index) => (
              <QuestionCard
                key={question.id}
                question={question}
                index={(manager.page - 1) * manager.PAGE_SIZE + index}
                typeLabel={t(`banks.typeLabels.${question.type}`)}
                pointLabel={question.points === 1 ? t("banks.pointSingular") : t("banks.pointPlural")}
                explanationPrefix={t("banks.explanationPrefix")}
                onEdit={manager.openEdit}
                onDelete={(targetQuestion) => manager.setConfirmDeleteQuestion(targetQuestion)}
                editTitle={t("banks.editQuestion")}
                deleteTitle={t("banks.deleteQuestion")}
              />
            ))}
          </div>
          <Pagination page={manager.page} totalPages={manager.totalPages} onChange={manager.setPage} totalItems={manager.totalQuestions} pageSize={manager.PAGE_SIZE} />
        </>
      ) : null}

      {manager.confirmDeleteQuestion && (
        <ConfirmDialog
          title={t("banks.deleteQuestionTitle")}
          description={`Pitanje "${manager.confirmDeleteQuestion.text.slice(0, 60)}${
            manager.confirmDeleteQuestion.text.length > 60 ? "..." : ""
          }" će biti trajno obrisano.`}
          confirmLabel={t("banks.deleteQuestionConfirm")}
          danger
          icon={<Trash size={16} />}
          loading={manager.isDeleting}
          onConfirm={() => manager.confirmDelete(manager.confirmDeleteQuestion!.id)}
          onCancel={() => manager.setConfirmDeleteQuestion(null)}
        />
      )}
    </div>
  );
}
