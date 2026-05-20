// Confirmation dialog for permanently deleting a form.
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "../../../shared/components/ui/modals/ConfirmDialog";
import * as Icon from "../../../shared/components/icons";

interface DeleteFormDialogProps {
  open: boolean;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteFormDialog({ open, loading, onConfirm, onCancel }: DeleteFormDialogProps) {
  const { t } = useTranslation("forms");
  if (!open) return null;

  return (
    <ConfirmDialog
      title={t("deleteDialog.title")}
      description={
        <>
          {t("deleteDialog.description")}
          <br />
          {t("deleteDialog.irreversible")}
        </>
      }
      confirmLabel={t("deleteDialog.confirm")}
      cancelLabel={t("deleteDialog.cancel")}
      loading={loading}
      onConfirm={onConfirm}
      onCancel={onCancel}
      icon={<Icon.Trash size={20} />}
      danger
    />
  );
}
