import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import { UserPlus, X, Check } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import {
  AcademicFieldsSection,
  IdentityFieldsSection,
  useAddStudentModalManager,
  type AddStudentModalProps,
} from "./add-student-modal";

export function AddStudentModal({ isOpen, saving, onSave, onCancel }: AddStudentModalProps) {
  const { t } = useTranslation("subjects");
  const manager = useAddStudentModalManager({ onSave, t });

  // Reset form when the panel opens (it stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) manager.reset();
  }

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onCancel}
      title={t("students.add.title")}
      subtitle={t("students.add.subtitle")}
      icon={<UserPlus size={18} className="text-primary-300" />}
      closeLabel={t("students.add.cancel")}
      footer={
        <div className="flex gap-2">
          <Button variant="primary" fullWidth onClick={manager.submit} loading={saving} icon={<Check size={16} />}>
            {saving ? t("students.add.creating") : t("students.add.confirm")}
          </Button>
          <Button variant="secondary" fullWidth onClick={onCancel} disabled={saving} icon={<X size={16} />}>
            {t("students.add.cancel")}
          </Button>
        </div>
      }
    >
      <FormError message={manager.error} className="mb-4" />

      <div className="space-y-3">
        <AcademicFieldsSection form={manager.form} t={t} onFieldChange={manager.setField} />
        <IdentityFieldsSection
          form={manager.form}
          t={t}
          autoEmail={manager.autoEmail}
          showPw={manager.showPw}
          emailManuallyEdited={manager.emailManuallyEdited}
          onFieldChange={manager.setField}
          onEmailChange={manager.setEmailField}
          onResetEmail={manager.resetEmailToAuto}
          onTogglePassword={() => manager.setShowPw((prev) => !prev)}
        />
      </div>
    </SidePanel>
  );
}
