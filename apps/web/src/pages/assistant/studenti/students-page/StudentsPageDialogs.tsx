import { useTranslation } from "react-i18next";
import { EditStudentModal } from "../../../../features/students";
import { Button } from "@tapizlabs/ui";
import { BaseModal } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import { RefreshCw, UserCheck, Trash, Copy, Check } from "@tapizlabs/ui";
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
  confirmDelete: FMStudentRow | null;
  deleteLoading: boolean;
  onDeleteConfirm: () => void;
  onDeleteCancel: () => void;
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
}

export function StudentsPageDialogs({
  confirmApprove,
  approveLoading,
  onApproveConfirm,
  onApproveCancel,
  confirmDelete,
  deleteLoading,
  onDeleteConfirm,
  onDeleteCancel,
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

      {confirmDelete && (
        <ConfirmDialog
          title={t("studentsPage.deleteTitle", { firstName: confirmDelete.firstName, lastName: confirmDelete.lastName })}
          description={t("studentsPage.deleteDesc")}
          confirmLabel={t("studentsPage.deleteLabel")}
          danger
          icon={<Trash size={16} />}
          loading={deleteLoading}
          onConfirm={onDeleteConfirm}
          onCancel={onDeleteCancel}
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
          icon={<RefreshCw size={22} />}
        />
      )}

      {resetResult && (
        <BaseModal isOpen onClose={onCloseResetResult} title={t("studentsPage.resetSuccessTitle")} icon={<RefreshCw size={22} />} xShown size="sm">
          <div className="space-y-4">
            <p className="text-sm text-ink-600">
              {t("studentsPage.resetSuccessDesc", {
                name: `${resetResult.student.firstName} ${resetResult.student.lastName}`,
              })}
            </p>
            <div className="flex items-center gap-2 rounded-md border border-border/60 bg-ink-100 px-3 py-2">
              <code className="flex-1 select-all break-all text-sm text-primary-400">
                {resetResult.temporaryPassword}
              </code>
              <Button variant="secondary" icon={<Copy size={13} />} onClick={onCopyPassword} className="shrink-0">
                {copied ? t("studentsPage.resetPasswordCopied") : t("studentsPage.resetPasswordCopy")}
              </Button>
            </div>
            <div className="flex justify-end">
              <Button variant="primary" icon={<Check size={13} />} onClick={onCloseResetResult}>
                {t("studentsPage.resetPasswordClose")}
              </Button>
            </div>
          </div>
        </BaseModal>
      )}

      <EditStudentModal
        student={editStudent}
        isOpen={editStudent !== null}
        saving={updateLoading}
        onSave={onEditSave}
        onCancel={onEditCancel}
      />
    </>
  );
}

