import { useTranslation } from "react-i18next";
import { BaseModal, Button, Check, Edit, Plus, X } from "@tapizlabs/ui";
import { QuestionInlineForm, type useQuestionBankDetailManager } from "./question-bank-detail";

interface Props {
  bankName: string;
  manager: ReturnType<typeof useQuestionBankDetailManager>;
}

/** Writing a new question or changing one. */
export function QuestionFormDialog({ bankName, manager }: Props) {
  const { t } = useTranslation("knowledge");
  const editing = manager.editingQuestion !== null;

  return (
    <BaseModal
      isOpen={manager.isFormOpen}
      onClose={manager.cancelForm}
      size="xl"
      title={editing ? t("banks.editQuestionTitle") : t("banks.newQuestion")}
      subtitle={bankName}
      icon={editing ? <Edit size={18} /> : <Plus size={18} />}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={manager.cancelForm} disabled={manager.isSaving}>{t("banks.cancel")}</Button>
          <Button icon={<Check size={15} />} disabled={!manager.canSubmitForm} loading={manager.isSaving} onClick={manager.submitQuestion}>{t("banks.saveQuestion")}</Button>
        </>
      )}
    >
      <QuestionInlineForm
        form={manager.form}
        setForm={manager.setForm}
        bankTags={manager.bankTags}
        selectedTagIds={manager.selectedTagIds}
        onToggleTag={manager.toggleTag}
      />
    </BaseModal>
  );
}
