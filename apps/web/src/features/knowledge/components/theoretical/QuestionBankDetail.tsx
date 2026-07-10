import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import { Skeleton } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { Book, Check, Edit, Eye, Plus, Trash, X } from "@tapizlabs/ui";
import {
  QuestionCard,
  QuestionInlineForm,
  useQuestionBankDetailManager,
  type QuestionWithTags,
} from "./question-bank-detail";

interface Props {
  isOpen: boolean;
  bankId: number;
  bankName: string;
  subjectId: number;
  autoOpenForm?: boolean;
  mode?: "questions" | "new-question";
  onClose: () => void;
  onOpenTags?: () => void;
}

const FORM_CLOSE_DELAY_MS = 180;

function QuestionListSkeleton() {
  return (
    <div className="animate-pulse space-y-2">
      {[0, 1, 2].map((index) => (
        <div key={index} className="rounded-lg space-y-2 border border-border-hi bg-ink-300 px-4 py-3">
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

export function QuestionBankDetail({
  isOpen,
  bankId,
  bankName,
  subjectId,
  autoOpenForm = false,
  mode = "questions",
  onClose,
  onOpenTags,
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

  const showQuestionList = mode === "questions" && !manager.isFormOpen;
  const showForm = mode === "new-question" || manager.isFormOpen || isFormClosing;
  const isEditing = manager.editingQuestion !== null;

  const handleCancelForm = () => {
    if (mode === "new-question") {
      onClose();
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

  // SidePanel header reflects the current activity; the form no longer repeats
  // its own title card, and the question list no longer repeats this header.
  const panelTitle = showForm
    ? isEditing
      ? t("banks.editQuestionTitle")
      : t("banks.newQuestion")
    : t("banks.viewQuestions");
  const panelIcon = showForm ? (
    isEditing ? <Edit size={18} className="text-primary-300" /> : <Plus size={18} className="text-primary-300" />
  ) : (
    <Eye size={18} className="text-primary-300" />
  );

  // Action buttons always live at the bottom of the SidePanel (footer slot).
  const footer = showForm ? (
    <div className="flex gap-2">
      <Button
        fullWidth
        icon={<Check size={14} />}
        disabled={!manager.canSubmitForm}
        loading={manager.isSaving}
        onClick={manager.submitQuestion}
      >
        {t("banks.saveQuestion")}
      </Button>
      <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={handleCancelForm} disabled={manager.isSaving}>
        {t("banks.cancel")}
      </Button>
    </div>
  ) : undefined;

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={panelTitle}
      subtitle={bankName}
      icon={panelIcon}
      closeLabel={t("banks.cancel")}
      footer={footer}
    >
      {manager.isLoading || !manager.bank ? (
        <div className="space-y-4">
          <Skeleton className="h-8 w-full" />
          <QuestionListSkeleton />
        </div>
      ) : (
        <div className="space-y-4">
          {showQuestionList && (
            <div className="rounded-xl border border-border bg-ink-200 p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="mt-1 text-sm text-txt-4">
                    {t("banks.questions_other", { count: manager.totalQuestions })}
                  </p>
                </div>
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
              </div>
            </div>
          )}

          {showForm && (
            <div className={`transition-all duration-200 ${isFormClosing ? "translate-x-2 opacity-0" : "translate-x-0 opacity-100"}`}>
              <QuestionInlineForm
                form={manager.form}
                setForm={manager.setForm}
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
            <div className="rounded-lg border border-dashed border-border-hi py-10 text-center">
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
      )}
    </SidePanel>
  );
}
