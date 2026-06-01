import { useTranslation } from "react-i18next";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { Plus, Trash } from "../../../../shared/components/icons";
import { BankTagsPanel } from "./BankTagsPanel";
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
}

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

export function QuestionBankDetail({ bankId, bankName, subjectId, autoOpenForm = false }: Props) {
  const { t } = useTranslation("knowledge");
  const manager = useQuestionBankDetailManager({ bankId, subjectId, autoOpenForm });

  if (manager.isLoading) return <QuestionBankDetailSkeleton />;
  if (!manager.bank) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-txt-1">{bankName}</h3>
          <p className="mt-0.5 text-xs text-txt-4">
            {t("banks.questions_other", { count: manager.totalQuestions })}
          </p>
        </div>
        {!manager.isFormOpen && (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" icon={<Plus size={15} />} onClick={manager.openNew}>
              {t("banks.addQuestion")}
            </Button>
          </div>
        )}
      </div>

      <BankTagsPanel bankId={bankId} />

      {manager.isFormOpen && (
        <QuestionInlineForm
          title={manager.editingQuestion ? t("banks.editQuestionTitle") : t("banks.newQuestion")}
          form={manager.form}
          setForm={manager.setForm}
          onSubmit={manager.submitQuestion}
          onCancel={manager.cancelForm}
          isPending={manager.isSaving}
          bankTags={manager.bankTags}
          selectedTagIds={manager.selectedTagIds}
          onToggleTag={manager.toggleTag}
        />
      )}

      <SearchInput
        value={manager.searchInput}
        onChange={manager.setSearchInput}
        placeholder={t("banks.searchQuestions")}
        className="w-full"
        inputClassName="input-field w-full text-sm"
      />

      {manager.isQuestionsLoading ? (
        <QuestionListSkeleton />
      ) : manager.totalQuestions === 0 && !manager.isFormOpen ? (
        <div className="border border-dashed border-border-hi py-10 text-center">
          <p className="text-sm text-txt-3">
            {manager.search ? t("banks.noQuestionsSearch") : t("banks.noQuestionsEmpty")}
          </p>
        </div>
      ) : (
        <>
        <div className="space-y-2">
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
      )}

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
