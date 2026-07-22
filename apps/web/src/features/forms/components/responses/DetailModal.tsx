import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import {
  DetailModalFooter,
  DetailModalHeader,
  EditableQuestionField,
  ReadOnlyAnswerField,
  formatSubmittedAt,
  useDetailModalManager,
  type DetailModalProps,
} from "./detail-modal";

export function DetailModal({
  response,
  questions,
  index,
  isOwner,
  defaultEditing,
  onClose,
  onPrev,
  onNext,
  onSave,
}: DetailModalProps) {
  const { t, i18n } = useTranslation("forms");
  const manager = useDetailModalManager({
    response,
    defaultEditing,
    onClose,
    onPrev,
    onNext,
    onSave,
  });

  return createPortal(
    <div className="fixed inset-0 z-9999 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={manager.editing ? undefined : onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("modal.responseTitle", { index: index + 1 })}
        className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-border/65 bg-ink-200 shadow-(--tapiz-shadow-lg) animate-scale-in sm:max-h-[90vh] sm:rounded-2xl"
      >
        <DetailModalHeader
          title={t("modal.responseTitle", { index: index + 1 })}
          submittedAt={formatSubmittedAt(response.submittedAt, i18n.language)}
          showEditButton={Boolean(isOwner && onSave && !manager.editing)}
          showCloseButton={!manager.editing}
          editLabel={t("modal.edit")}
          onStartEdit={manager.startEditing}
          onClose={onClose}
        />

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {questions.map((question) =>
            manager.editing ? (
              <EditableQuestionField
                key={question.id}
                question={question}
                value={manager.draft[question.id]}
                onSetField={manager.setField}
                onToggleCheckbox={manager.toggleCheckbox}
              />
            ) : (
              <ReadOnlyAnswerField key={question.id} question={question} answer={response.answers[question.id]} noAnswerLabel={t("modal.noAnswer")} />
            ),
          )}
        </div>

        <DetailModalFooter
          editing={manager.editing}
          saving={manager.saving}
          hasPrev={Boolean(onPrev)}
          hasNext={Boolean(onNext)}
          saveLabel={t("modal.save")}
          savingLabel={t("modal.saving")}
          cancelLabel={t("modal.cancel")}
          prevLabel={t("modal.prev")}
          nextLabel={t("modal.next")}
          keyboardHintLabel={t("modal.keyboardNav")}
          onCancelEdit={manager.cancelEditing}
          onSave={() => void manager.saveChanges()}
          onPrev={onPrev}
          onNext={onNext}
        />
      </div>
    </div>,
    document.body,
  );
}
