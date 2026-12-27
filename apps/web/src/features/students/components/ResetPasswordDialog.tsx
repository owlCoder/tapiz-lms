import { BaseModal, Button, Check, Copy, RefreshCw } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";

interface ResetPasswordDialogProps {
  name: string;
  password: string;
  copied: boolean;
  onCopy: () => void;
  onClose: () => void;
}

/** The temporary password, shown once after a reset. */
export function ResetPasswordDialog({ name, password, copied, onCopy, onClose }: ResetPasswordDialogProps) {
  const { t } = useNamespace("subjects");

  return (
    <BaseModal
      isOpen
      size="sm"
      closeOnBackdrop={false}
      onClose={onClose}
      title={t("studentsPage.resetSuccessTitle")}
      subtitle={name}
      icon={<RefreshCw size={18} />}
      footer={<Button variant="secondary" icon={<Check size={15} />} onClick={onClose}>{t("studentsPage.resetPasswordClose")}</Button>}
    >
      <p className="text-sm text-txt-3">{t("studentsPage.resetSuccessDesc")}</p>
      <code className="mt-3 block select-all break-all rounded-(--tapiz-radius-card) bg-(--tapiz-bg-surface-muted) px-4 py-4 text-center text-lg font-semibold text-txt-1">
        {password}
      </code>
      <Button variant="primary" fullWidth className="mt-3" icon={copied ? <Check size={15} /> : <Copy size={15} />} onClick={onCopy}>
        {copied ? t("studentsPage.resetPasswordCopied") : t("studentsPage.resetPasswordCopy")}
      </Button>
    </BaseModal>
  );
}
