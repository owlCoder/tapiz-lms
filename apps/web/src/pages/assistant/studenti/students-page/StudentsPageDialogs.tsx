import { useTranslation } from "react-i18next";
import { AddStudentModal, EditStudentModal, type AddStudentPayload } from "../../../../features/students";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { BaseModal } from "../../../../shared/components/ui/modals/BaseModal";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import { Refresh, UserCheck } from "../../../../shared/components/icons";
import type { Student } from "../../../../shared/models/Student";
import type { FMStudentRow } from "../../../../features/facultyManager";

type ResetResult = {
  student: Student;
  temporaryPassword: string;
};

interface Props {
  confirmApprove: FMStudentRow | null;
  approveLoading: boolean;
  onApproveConfirm: () => void;
  onApproveCancel: () => void;
  confirmStudent: Student | null;
  resetLoading: boolean;
  onResetConfirm: () => void;
  onResetCancel: () => void;
  resetResult: ResetResult | null;
  copied: boolean;
  onCopyPassword: () => void;
  onCloseResetResult: () => void;
  editStudent: Student | null;
  updateLoading: boolean;
  onEditSave: (data: Partial<Student>) => void;
  onEditCancel: () => void;
  addStudentOpen: boolean;
  createLoading: boolean;
  onAddStudent: (data: AddStudentPayload) => void;
  onAddCancel: () => void;
}

export function StudentsPageDialogs({
  confirmApprove,
  approveLoading,
  onApproveConfirm,
  onApproveCancel,
  confirmStudent,
  resetLoading,
  onResetConfirm,
  onResetCancel,
  resetResult,
  copied,
  onCopyPassword,
  onCloseResetResult,
  editStudent,
  updateLoading,
  onEditSave,
  onEditCancel,
  addStudentOpen,
  createLoading,
  onAddStudent,
  onAddCancel,
}: Props) {
  const { t } = useTranslation("subjects");

  return (
    <>
      {confirmApprove && (
        <ConfirmDialog
          title={t("studentsPage.approveTitle", { firstName: confirmApprove.firstName, lastName: confirmApprove.lastName })}
          description={t("studentsPage.approveDesc")}
          confirmLabel={t("studentsPage.approveLabel")}
          danger={false}
          icon={<UserCheck size={16} />}
          loading={approveLoading}
          onConfirm={onApproveConfirm}
          onCancel={onApproveCancel}
        />
      )}

      {confirmStudent && (
        <ConfirmDialog
          title={t("studentsPage.resetTitle")}
          description={t("studentsPage.resetDesc", { name: `${confirmStudent.firstName} ${confirmStudent.lastName}` })}
          confirmLabel={t("studentsPage.resetConfirm")}
          loading={resetLoading}
          onConfirm={onResetConfirm}
          onCancel={onResetCancel}
          icon={<Refresh size={22} />}
        />
      )}

      {resetResult && (
        <BaseModal isOpen onClose={onCloseResetResult} title={t("studentsPage.resetSuccessTitle")} icon={<Refresh size={22} />} xShown size="sm">
          <div className="space-y-4">
            <p className="text-sm text-ink-600">
              {t("studentsPage.resetSuccessDesc", {
                name: `${resetResult.student.firstName} ${resetResult.student.lastName}`,
              })}
            </p>
            <div className="flex items-center gap-2 rounded-md border border-border bg-ink-100 px-3 py-2">
              <code className="flex-1 select-all break-all font-mono text-sm text-primary-400">
                {resetResult.temporaryPassword}
              </code>
              <Button variant="secondary" onClick={onCopyPassword} className="shrink-0">
                {copied ? t("studentsPage.resetPasswordCopied") : t("studentsPage.resetPasswordCopy")}
              </Button>
            </div>
            <div className="flex justify-end">
              <Button variant="primary" onClick={onCloseResetResult}>
                {t("studentsPage.resetPasswordClose")}
              </Button>
            </div>
          </div>
        </BaseModal>
      )}

      {editStudent && (
        <EditStudentModal student={editStudent} saving={updateLoading} onSave={onEditSave} onCancel={onEditCancel} />
      )}

      {addStudentOpen && <AddStudentModal saving={createLoading} onSave={onAddStudent} onCancel={onAddCancel} />}
    </>
  );
}
