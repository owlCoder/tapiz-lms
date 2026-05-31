import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "../../../shared/components/ui/modals/ConfirmDialog";
import { Trash } from "../../../shared/components/icons";
import type { DeleteTarget } from "./types";

interface Props {
  deleteTarget: DeleteTarget;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function FMDepartmentsDeleteDialog({ deleteTarget, loading, onConfirm, onCancel }: Props) {
  const { t } = useTranslation("admin");

  if (!deleteTarget) return null;

  return (
    <ConfirmDialog
      title={t("universities.confirm.deleteTitle", { name: deleteTarget.item.name })}
      description={deleteTarget.type === "dept" ? t("fm.departments.confirm.deleteDesc_dept") : t("fm.departments.confirm.deleteDesc_chair")}
      confirmLabel={t("fm.departments.confirm.deleteLabel")}
      danger
      icon={<Trash size={16} />}
      loading={loading}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
