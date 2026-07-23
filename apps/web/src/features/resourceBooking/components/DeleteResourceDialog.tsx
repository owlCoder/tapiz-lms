import { useTranslation } from "react-i18next";
import { ConfirmDialog, Trash } from "@tapizlabs/ui";

interface DeleteResourceDialogProps {
  /** Works for both `ResourceDto` (equipment) and `RoomDto` (rooms) — only `name` is needed. */
  target: { name: string } | null;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteResourceDialog({ target, loading, onConfirm, onCancel }: DeleteResourceDialogProps) {
  const { t } = useTranslation("resourceBooking");

  if (!target) return null;

  return (
    <ConfirmDialog
      title={t("delete.title", { name: target.name })}
      description={t("delete.description")}
      confirmLabel={t("delete.confirm")}
      danger
      icon={<Trash size={16} />}
      loading={loading}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
