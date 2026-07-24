import { useTranslation } from "react-i18next";
import { ConfirmDialog, Trash } from "@tapizlabs/ui";

interface DeleteTimetableVersionDialogProps {
  target: { label: string } | null;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteTimetableVersionDialog({ target, loading, onConfirm, onCancel }: DeleteTimetableVersionDialogProps) {
  const { t } = useTranslation("timetable");

  if (!target) return null;

  return (
    <ConfirmDialog
      title={t("versions.deleteTitle", { name: target.label })}
      description={t("versions.deleteDescription")}
      confirmLabel={t("delete.confirm")}
      danger
      icon={<Trash size={16} />}
      loading={loading}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
