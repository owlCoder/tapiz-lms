import { ConfirmDialog, RefreshCw, Trash, UserCheck } from "@tapizlabs/ui";
import { AddStudentDialog, EditStudentDialog, ResetPasswordDialog } from "../../../../features/students";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { useStudentsPageActions } from "./useStudentsPageActions";

/** Every dialog the students page opens. */
export function StudentsPageDialogs({ actions }: { actions: ReturnType<typeof useStudentsPageActions> }) {
  const { t } = useNamespace("subjects");
  const { confirmApprove, confirmDelete, confirmStudent, resetResult, editStudent } = actions;

  return (
    <>
      {actions.addStudentOpen && (
        <AddStudentDialog saving={actions.createStudent.isPending} onSave={actions.handleAddStudent} onClose={() => actions.setAddStudentOpen(false)} />
      )}

      {editStudent && (
        <EditStudentDialog
          key={editStudent.id}
          student={editStudent}
          saving={actions.updateStudent.isPending}
          onSave={actions.handleEditSave}
          onResetPassword={() => { actions.setEditStudent(null); actions.setConfirmStudent(editStudent); }}
          onClose={() => actions.setEditStudent(null)}
        />
      )}

      {confirmApprove && (
        <ConfirmDialog
          title={t("studentsPage.approveTitle", { firstName: confirmApprove.firstName, lastName: confirmApprove.lastName })}
          description={t("studentsPage.approveDesc")}
          confirmLabel={t("studentsPage.approveLabel")}
          icon={<UserCheck size={18} />}
          confirmIcon={<UserCheck size={15} />}
          loading={actions.approveStudent.isPending}
          onConfirm={actions.handleApproveConfirm}
          onCancel={() => actions.setConfirmApprove(null)}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={t("studentsPage.deleteTitle", { firstName: confirmDelete.firstName, lastName: confirmDelete.lastName })}
          description={t("studentsPage.deleteDesc")}
          confirmLabel={t("studentsPage.deleteLabel")}
          danger
          icon={<Trash size={18} />}
          confirmIcon={<Trash size={15} />}
          loading={actions.deleteStudent.isPending}
          onConfirm={actions.handleDeleteConfirm}
          onCancel={() => actions.setConfirmDelete(null)}
        />
      )}

      {confirmStudent && (
        <ConfirmDialog
          title={t("studentsPage.resetTitle")}
          description={t("studentsPage.resetDesc", { name: `${confirmStudent.firstName} ${confirmStudent.lastName}` })}
          confirmLabel={t("studentsPage.resetConfirm")}
          icon={<RefreshCw size={18} />}
          confirmIcon={<RefreshCw size={15} />}
          loading={actions.resetPassword.isPending}
          onConfirm={actions.handleResetConfirm}
          onCancel={() => actions.setConfirmStudent(null)}
        />
      )}

      {resetResult && (
        <ResetPasswordDialog
          name={`${resetResult.student.firstName} ${resetResult.student.lastName}`}
          password={resetResult.temporaryPassword}
          copied={actions.copied}
          onCopy={actions.handleCopyPassword}
          onClose={() => actions.setResetResult(null)}
        />
      )}
    </>
  );
}
