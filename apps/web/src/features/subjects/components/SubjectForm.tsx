import { BaseModal, Button, Check, Edit, Plus, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { SubjectFormBody } from "./SubjectFormBody";
import type { SubjectFormProps } from "./SubjectForm.types";

/** The dialog that creates or edits a subject. */
export function SubjectForm(props: SubjectFormProps) {
  const { t } = useNamespace("subjects");
  const { isOpen, mode, name, code, academicYear, loading, onSubmit, onCancel } = props;
  const editing = mode === "edit";

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onCancel}
      size="2xl"
      title={editing ? t("form.editTitle") : t("form.createTitle")}
      subtitle={editing ? `${name} · ${code}` : undefined}
      icon={editing ? <Edit size={18} /> : <Plus size={18} />}
      closeOnBackdrop={false}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} icon={<X size={15} />}>{t("form.cancel")}</Button>
          <Button variant="primary" onClick={onSubmit} disabled={!name.trim() || !code.trim() || !academicYear} loading={loading} icon={<Check size={15} />}>
            {editing ? t("form.save") : t("form.create")}
          </Button>
        </>
      }
    >
      <SubjectFormBody {...props} />
    </BaseModal>
  );
}
