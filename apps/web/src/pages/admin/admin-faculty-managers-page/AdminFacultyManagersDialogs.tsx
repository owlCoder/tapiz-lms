import { useTranslation } from "react-i18next";
import { BaseModal } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { RefreshCw, Trash, UserCheck, UserMinus, Copy, Check } from "@tapizlabs/ui";
import type { FacultyManager } from "../../../features/admin";

type ResetResult = {
  manager: FacultyManager;
  temporaryPassword: string;
};

interface Props {
  confirmToggle: FacultyManager | null;
  deleteTarget: FacultyManager | null;
  resetTarget: FacultyManager | null;
  resetResult: ResetResult | null;
  copied: boolean;
  activatePending: boolean;
  deletePending: boolean;
  resetPending: boolean;
  onConfirmToggle: () => void;
  onCancelToggle: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
  onConfirmReset: () => void;
  onCancelReset: () => void;
  onCopyPassword: () => void;
  onCloseResetResult: () => void;
}

export function AdminFacultyManagersDialogs({
  confirmToggle,
  deleteTarget,
  resetTarget,
  resetResult,
  copied,
  activatePending,
  deletePending,
  resetPending,
  onConfirmToggle,
  onCancelToggle,
  onConfirmDelete,
  onCancelDelete,
  onConfirmReset,
  onCancelReset,
  onCopyPassword,
  onCloseResetResult,
}: Props) {
  const { t } = useTranslation("admin");

  return (
    <>
      {confirmToggle && (
        <ConfirmDialog
          title={
            confirmToggle.isActive
              ? t("facultyManagers.confirm.deactivateTitle", { firstName: confirmToggle.firstName, lastName: confirmToggle.lastName })
              : t("facultyManagers.confirm.activateTitle", { firstName: confirmToggle.firstName, lastName: confirmToggle.lastName })
          }
          description={confirmToggle.isActive ? t("facultyManagers.confirm.deactivateDesc") : t("facultyManagers.confirm.activateDesc")}
          confirmLabel={confirmToggle.isActive ? t("facultyManagers.confirm.deactivateLabel") : t("facultyManagers.confirm.activateLabel")}
          danger={confirmToggle.isActive ?? false}
          icon={confirmToggle.isActive ? <UserMinus size={16} /> : <UserCheck size={16} />}
          loading={activatePending}
          onConfirm={onConfirmToggle}
          onCancel={onCancelToggle}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={t("facultyManagers.confirm.deleteTitle", { firstName: deleteTarget.firstName, lastName: deleteTarget.lastName })}
          description={t("facultyManagers.confirm.deleteDesc")}
          confirmLabel={t("facultyManagers.confirm.deleteLabel")}
          danger
          icon={<Trash size={16} />}
          loading={deletePending}
          onConfirm={onConfirmDelete}
          onCancel={onCancelDelete}
        />
      )}

      {resetTarget && (
        <ConfirmDialog
          title={t("facultyManagers.confirm.resetTitle")}
          description={t("facultyManagers.confirm.resetDesc", { firstName: resetTarget.firstName, lastName: resetTarget.lastName })}
          confirmLabel={t("facultyManagers.confirm.resetLabel")}
          icon={<RefreshCw size={16} />}
          loading={resetPending}
          onConfirm={onConfirmReset}
          onCancel={onCancelReset}
        />
      )}

      {resetResult && (
        <BaseModal isOpen onClose={onCloseResetResult} title={t("facultyManagers.confirm.resetSuccessTitle")} icon={<RefreshCw size={22} />} xShown size="sm">
          <div className="space-y-4">
            <p className="text-sm text-ink-600">
              {t("facultyManagers.confirm.resetSuccessDesc", {
                firstName: resetResult.manager.firstName,
                lastName: resetResult.manager.lastName,
              })}
            </p>
            <div className="flex items-center gap-2 rounded-md border border-border/60 bg-ink-100 px-3 py-2">
              <code className="flex-1 select-all break-all text-sm text-primary-400">{resetResult.temporaryPassword}</code>
              <Button variant="secondary" icon={<Copy size={13} />} onClick={onCopyPassword} className="shrink-0">
                {copied ? t("facultyManagers.confirm.resetPasswordCopied") : t("facultyManagers.confirm.resetPasswordCopy")}
              </Button>
            </div>
            <div className="flex justify-end">
              <Button variant="primary" icon={<Check size={13} />} onClick={onCloseResetResult}>
                {t("facultyManagers.confirm.resetPasswordClose")}
              </Button>
            </div>
          </div>
        </BaseModal>
      )}
    </>
  );
}

