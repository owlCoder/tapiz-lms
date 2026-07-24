import { useTranslation } from "react-i18next";
import { ConfirmDialog, Trash } from "@tapizlabs/ui";

interface DeleteTimetableEntryDialogProps {
  target: { id: number } | null;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteTimetableEntryDialog({ target, loading, onConfirm, onCancel }: DeleteTimetableEntryDialogProps) {
  const { t } = useTranslation("timetable");

  if (!target) return null;

  return (
    <ConfirmDialog
      title={t("entryForm.deleteTitle")}
      description={t("entryForm.deleteDescription")}
      confirmLabel={t("delete.confirm")}
      danger
      icon={<Trash size={16} />}
      loading={loading}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
