import { useTranslation } from "react-i18next";
import { Button } from "../../../shared/components/ui/forms/Button";
import { UserPlus, X, Check } from "../../../shared/components/icons";
import { FormError } from "../../../shared/components/ui/feedback/FormError";
import {
  AcademicFieldsSection,
  IdentityFieldsSection,
  useAddStudentModalManager,
  type AddStudentModalProps,
} from "./add-student-modal";

export function AddStudentModal({ saving, onSave, onCancel }: AddStudentModalProps) {
  const { t } = useTranslation("subjects");
  const manager = useAddStudentModalManager({ onSave, t });

  return (
    <div className="card border-2 border-primary-200">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50">
          <UserPlus size={18} className="text-primary-600" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900">{t("students.add.title")}</h3>
          <p className="mt-0.5 text-xs text-primary-600">{t("students.add.subtitle")}</p>
        </div>
      </div>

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

      <div className="mt-5 flex justify-start gap-2">
        <Button
          variant="primary"
          onClick={manager.submit}
          loading={saving}
          icon={<Check size={16} />}
          className="w-1/2 sm:w-auto"
        >
          {saving ? t("students.add.creating") : t("students.add.confirm")}
        </Button>
        <Button
          variant="secondary"
          onClick={onCancel}
          disabled={saving}
          icon={<X size={16} />}
          className="w-1/2 sm:w-auto"
        >
          {t("students.add.cancel")}
        </Button>
      </div>
    </div>
  );
}
