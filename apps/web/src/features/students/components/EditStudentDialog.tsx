import { useState, type FormEvent } from "react";
import { BaseModal, Button, Check, Edit, FormError, RefreshCw, Switch, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { Student } from "../../../shared/models/Student";
import { SettingRow } from "../../../shared/components/ui/SettingRow";
import { fullName, indexLabel } from "../../../utils/studentNames";
import { studentFieldsError, toStudentFields, toStudentUpdate, type StudentFields } from "../models/studentForm";
import { StudentFormFields } from "./StudentFormFields";

interface EditStudentDialogProps {
  student: Student;
  saving: boolean;
  onSave: (data: Partial<Student>) => void;
  onResetPassword: () => void;
  onClose: () => void;
}

/** A student's data, account status and password. Mounted only while it is open. */
export function EditStudentDialog({ student, saving, onSave, onResetPassword, onClose }: EditStudentDialogProps) {
  const { t } = useNamespace("subjects");
  const [fields, setFields] = useState<StudentFields>(() => toStudentFields(student));
  const [isActive, setActive] = useState(student.isActive);
  const [error, setError] = useState<string | null>(null);

  // Leaving for a new password would drop what was typed, so it waits for a save.
  const dirty = isActive !== student.isActive || JSON.stringify(fields) !== JSON.stringify(toStudentFields(student));

  const submit = () => {
    const problem = studentFieldsError(fields);
    setError(problem ? t(problem) : null);
    if (!problem) onSave(toStudentUpdate(fields, isActive));
  };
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
      title={fullName(student)}
      subtitle={indexLabel(student)}
      icon={<Edit size={18} />}
      footer={
        <>
          <Button variant="secondary" icon={<X size={15} />} disabled={saving} onClick={onClose}>{t("students.edit.cancel")}</Button>
          <Button variant="primary" icon={<Check size={15} />} loading={saving} onClick={submit}>{t("students.edit.save")}</Button>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <FormError message={error} />
        <StudentFormFields idPrefix="edit-student" fields={fields} onChange={(field, value) => setFields((current) => ({ ...current, [field]: value }))} />
        <div className="border-t border-border pt-3">
          <Switch className="pb-3" checked={isActive} onChange={setActive} label={t("students.edit.accountStatus")} description={isActive ? t("students.edit.canLogin") : t("students.edit.accessBlocked")} />
          <SettingRow label={t("students.add.passwordLabel")} hint={dirty ? t("students.edit.passwordDirty") : t("students.edit.passwordHint")}>
            <Button size="sm" variant="secondary" icon={<RefreshCw size={15} />} disabled={dirty} onClick={onResetPassword}>{t("students.table.resetPassword")}</Button>
          </SettingRow>
        </div>
        <button type="submit" hidden />
      </form>
    </BaseModal>
  );
}
