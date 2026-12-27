import { Ban, ConfirmDialog, RefreshCw, Trash } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { InstitutionConfirm } from "./institutionTypes";

interface InstitutionConfirmDialogProps {
  target: InstitutionConfirm;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function InstitutionConfirmDialog({ target, loading, onConfirm, onCancel }: InstitutionConfirmDialogProps) {
  const { t } = useNamespace("admin");
  const shared = { loading, onConfirm, onCancel };

  if (target.type === "deleteUniversity" || target.type === "deleteFaculty") {
    const group = target.type === "deleteUniversity" ? "universities" : "faculties";
    const name = target.type === "deleteUniversity" ? target.university.name : target.faculty.name;
    return (
      <ConfirmDialog
        {...shared}
        danger
        icon={<Trash size={16} />}
        title={t(`${group}.confirm.deleteTitle`, { name })}
        description={t(`${group}.confirm.deleteDesc`)}
        confirmLabel={t("shared.actions.delete")}
      />
    );
  }

  const unit = target.type === "archiveDepartment" ? target.department : target.chair;
  return (
    <ConfirmDialog
      {...shared}
      danger={unit.isActive}
      icon={unit.isActive ? <Ban size={16} /> : <RefreshCw size={16} />}
      confirmIcon={unit.isActive ? <Ban size={14} /> : <RefreshCw size={14} />}
      title={t(unit.isActive ? "departments.confirm.archiveTitle" : "departments.confirm.restoreTitle", { name: unit.name })}
      description={t(unit.isActive ? "departments.confirm.archiveDesc" : "departments.confirm.restoreDesc")}
      confirmLabel={t(unit.isActive ? "departments.archive" : "departments.restore")}
    />
  );
}
