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
    <div className="fixed inset-0 z-9999 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={manager.editing ? undefined : onClose} />
      <div className="relative flex max-h-[90vh] w-full max-w-lg flex-col border border-[var(--color-border-hi)] bg-[var(--color-ink-200)]">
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
              <ReadOnlyAnswerField key={question.id} question={question} answer={response.answers[question.id]} />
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
