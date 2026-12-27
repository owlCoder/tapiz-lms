import type { FormEvent } from "react";
import { BaseModal, Button, Eye, EyeOff, FormError, Input, UserPlus, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { StudentFormFields } from "./StudentFormFields";
import { useAddStudentModalManager, type AddStudentPayload } from "./add-student-modal";

interface AddStudentDialogProps {
  saving: boolean;
  onSave: (data: AddStudentPayload) => void;
  onClose: () => void;
}

/** A new student account, typed in by staff. Mounted only while it is open. */
export function AddStudentDialog({ saving, onSave, onClose }: AddStudentDialogProps) {
  const { t } = useNamespace("subjects");
  const { form, error, showPw, emailManuallyEdited, autoEmail, setShowPw, setField, setEmailField, resetEmailToAuto, submit } =
    useAddStudentModalManager({ onSave, t });
  const passwordToggle = showPw ? t("students.add.hidePassword") : t("students.add.showPassword");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit();
  };

  return (
    <BaseModal
      isOpen
      size="lg"
      closeOnBackdrop={false}
      onClose={onClose}
      title={t("students.add.title")}
      subtitle={t("students.add.subtitle")}
      icon={<UserPlus size={18} />}
      footer={
        <>
          <Button variant="secondary" icon={<X size={15} />} disabled={saving} onClick={onClose}>{t("students.add.cancel")}</Button>
          <Button variant="primary" icon={<UserPlus size={15} />} loading={saving} onClick={submit}>{t("students.add.confirm")}</Button>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <FormError message={error} />
        <StudentFormFields
          idPrefix="add-student"
          fields={form}
          onChange={(field, value) => (field === "email" ? setEmailField(value) : setField(field, value))}
          emailNote={
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-txt-3">
              {emailManuallyEdited ? t("students.add.emailManual") : form.email ? t("students.add.emailAuto") : t("students.add.emailHint")}
              {emailManuallyEdited && autoEmail && (
                <button type="button" onClick={resetEmailToAuto} className="cursor-pointer font-semibold text-txt-1 underline">
                  {t("students.add.revertEmail")}
                </button>
              )}
            </p>
          }
        />
        <div>
          <label className="label" htmlFor="add-student-password">{t("students.add.passwordLabel")}</label>
          <div className="flex gap-2">
            <Input
              id="add-student-password"
              className="min-w-0 flex-1"
              type={showPw ? "text" : "password"}
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => setField("password", event.target.value)}
            />
            <Button variant="secondary" iconOnly icon={showPw ? <EyeOff size={16} /> : <Eye size={16} />} title={passwordToggle} aria-label={passwordToggle} onClick={() => setShowPw((shown) => !shown)} />
          </div>
          <p className="mt-1 text-xs text-txt-3">{t("students.add.passwordPlaceholder")}</p>
        </div>
        <button type="submit" hidden />
      </form>
    </BaseModal>
  );
}
