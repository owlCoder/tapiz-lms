import { useTranslation } from "react-i18next";
import { ActionMenu, Book, Button, ConfirmDialog, Download, Edit, Ellipsis, EmptyState, Layers, Pdf, Plus, StatusBadge, Trash, X } from "@tapizlabs/ui";
import { Pagination } from "../../../../../shared/components/shared/Pagination";
import { SearchInput } from "../../../../../shared/components/shared/SearchInput";
import { DetailPane } from "../../../../../shared/components/ui/DetailPane";
import { PageLoadingState } from "../../../../../shared/components/ui/skeleton/PageLoadingState";
import type { QuestionBankSummaryDto } from "../../../models/QuestionBank";
import { QuestionCard, useQuestionBankDetailManager, type QuestionWithTags } from "./question-bank-detail";
import { QuestionFormDialog } from "./QuestionFormDialog";

interface Props {
  bank: QuestionBankSummaryDto;
  subjectId: number;
  exporting: boolean;
  loadingPdf: boolean;
  onBack: () => void;
  onOpenTags: () => void;
  onRename: () => void;
  onExport: () => void;
  onPdfExport: () => void;
  onDelete: () => void;
  onUnlink: () => void;
  onPublishFlashcards: () => void;
}

/** The selected bank with its questions on the page. */
export function QuestionBankDetail({
  bank, subjectId, exporting, loadingPdf, onBack, onOpenTags, onRename, onExport, onPdfExport, onDelete, onUnlink, onPublishFlashcards,
}: Props) {
  const { t } = useTranslation("knowledge");
  const manager = useQuestionBankDetailManager({ bankId: bank.id, subjectId });
  const toDelete = manager.confirmDeleteQuestion;

  return (
    <DetailPane
      title={bank.name}
      back={{ label: t("banks.backToList"), onBack }}
      meta={(
        <>
          {bank.isLinked && <StatusBadge variant="info" label={t("banks.link.linkedBadge")} />}
          <span>{t("banks.questions", { count: bank.questionCount })}</span>
        </>
      )}
      actions={(
        <>
          <Button size="sm" icon={<Plus size={15} />} onClick={manager.openNew}>{t("banks.newQuestion")}</Button>
          <Button size="sm" variant="secondary" icon={<Book size={15} />} onClick={onOpenTags}>{t("banks.tags.panelTitle")}</Button>
          <ActionMenu
            label={t("banks.actions")}
            icon={<Ellipsis size={16} />}
            buttonVariant="ghost"
            buttonIconOnly
            items={[
              // A bank with no questions has nothing to turn into cards.
              { key: "publish-flashcards", label: t("banks.publishFlashcards"), icon: <Layers size={15} />, disabled: bank.questionCount === 0, onSelect: onPublishFlashcards },
              { key: "rename", label: t("banks.rename"), icon: <Edit size={15} />, onSelect: onRename },
              { key: "export", label: t("banks.export"), icon: <Download size={15} />, disabled: exporting, onSelect: onExport },
              { key: "pdf", label: t("banks.pdfExport"), icon: <Pdf size={15} />, disabled: loadingPdf, onSelect: onPdfExport },
              bank.isLinked
                ? { key: "unlink", label: t("banks.link.unlinkFromSubject"), icon: <X size={15} />, danger: true, onSelect: onUnlink }
                : { key: "delete", label: t("banks.deleteBank"), icon: <Trash size={15} />, danger: true, onSelect: onDelete },
            ]}
          />
        </>
      )}
      footer={manager.totalPages > 1
        ? <Pagination page={manager.page} totalPages={manager.totalPages} onChange={manager.setPage} totalItems={manager.totalQuestions} pageSize={manager.PAGE_SIZE} />
        : undefined}
    >
      {(bank.questionCount > 0 || manager.search) && (
        <SearchInput value={manager.searchInput} onChange={manager.setSearchInput} placeholder={t("banks.searchQuestions")} />
      )}

      {manager.isLoading || manager.isQuestionsLoading ? (
        <PageLoadingState />
      ) : manager.totalQuestions === 0 ? (
        <EmptyState size="compact" surface={false} icon={<Book />} title={manager.search ? t("banks.noQuestionsSearch") : t("banks.noQuestionsEmpty")} />
      ) : (
        <ul className="space-y-3">
          {manager.questions.map((question: QuestionWithTags, index) => (
            <QuestionCard
              key={question.id}
              question={question}
              index={(manager.page - 1) * manager.PAGE_SIZE + index}
              typeLabel={t(`banks.typeLabels.${question.type}`)}
              pointLabel={question.points === 1 ? t("banks.pointSingular") : t("banks.pointPlural")}
              explanationPrefix={t("banks.explanationPrefix")}
              onEdit={manager.openEdit}
              onDelete={manager.setConfirmDeleteQuestion}
              editTitle={t("banks.editQuestion")}
              deleteTitle={t("banks.deleteQuestion")}
            />
          ))}
        </ul>
      )}

      {manager.isFormOpen && <QuestionFormDialog bankName={bank.name} manager={manager} />}

      {toDelete && (
        <ConfirmDialog
          title={t("banks.deleteQuestionTitle")}
          description={t("banks.deleteQuestionDesc", { text: toDelete.text.slice(0, 60) })}
          confirmLabel={t("banks.deleteQuestionConfirm")}
          danger
          icon={<Trash size={20} className="text-warn" />}
          loading={manager.isDeleting}
          onConfirm={() => manager.confirmDelete(toDelete.id)}
          onCancel={() => manager.setConfirmDeleteQuestion(null)}
        />
      )}
    </DetailPane>
  );
}
