import { BaseModal, Eye } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import {
  DetailModalFooter,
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

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={t("modal.responseTitle", { index: index + 1 })}
      subtitle={formatSubmittedAt(response.submittedAt, i18n.language)}
      icon={<Eye size={20} />}
      size="lg"
      xShown={!manager.editing}
      closeOnBackdrop={!manager.editing}
      // Escape is owned by useDetailModalManager: it cancels an edit instead of closing.
      closeOnEscape={false}
      footer={
        <DetailModalFooter
          editing={manager.editing}
          saving={manager.saving}
          hasPrev={Boolean(onPrev)}
          hasNext={Boolean(onNext)}
          showEditButton={Boolean(isOwner && onSave)}
          editLabel={t("modal.edit")}
          saveLabel={t("modal.save")}
          cancelLabel={t("modal.cancel")}
          prevLabel={t("modal.prev")}
          nextLabel={t("modal.next")}
          keyboardHintLabel={t("modal.keyboardNav")}
          onStartEdit={manager.startEditing}
          onCancelEdit={manager.cancelEditing}
          onSave={() => void manager.saveChanges()}
          onPrev={onPrev}
          onNext={onNext}
        />
      }
    >
      <div className="space-y-4">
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
    </BaseModal>
  );
}
